import assert from "node:assert/strict";
import test from "node:test";
import Trip from "../src/models/Trip.js";
import { createTrip, getMyTrips } from "../src/controllers/trip.controller.js";
import app from "../src/app.js";

function createResponse() {
  return {
    statusCode: undefined,
    body: undefined,
    status(statusCode) {
      this.statusCode = statusCode;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
}

test("creates a trip with the authenticated user as its owner", async () => {
  const originalCreate = Trip.create;
  let createdTrip;
  Trip.create = async (value) => {
    createdTrip = value;
    return {
      id: "trip-123",
      ...value,
      createdAt: new Date("2026-01-01T00:00:00.000Z"),
      updatedAt: new Date("2026-01-01T00:00:00.000Z"),
    };
  };
  const response = createResponse();

  try {
    await createTrip(
      {
        auth: { userId: "owner-123" },
        body: {
          name: "Japan",
          destination: "Kyoto",
          startDate: "2026-07-10",
          endDate: "2026-07-15",
          description: "",
          currency: "USD",
        },
      },
      response,
      (error) => {
        throw error;
      },
    );
  } finally {
    Trip.create = originalCreate;
  }

  assert.equal(response.statusCode, 201);
  assert.equal(createdTrip.createdBy, "owner-123");
  assert.equal(response.body.trip.createdBy, "owner-123");
  assert.equal(response.body.trip.name, "Japan");
  assert.equal(response.body.trip.budget, null);
});

test("lists only trips owned by the authenticated user", async () => {
  const originalFind = Trip.find;
  let query;
  Trip.find = (value) => {
    query = value;
    return {
      sort(sortOrder) {
        assert.deepEqual(sortOrder, { startDate: 1, createdAt: -1 });
        return {
          lean: async () => [
            {
              _id: { toString: () => "trip-123" },
              name: "Japan",
              destination: "Kyoto",
              startDate: new Date("2026-07-10T00:00:00.000Z"),
              endDate: new Date("2026-07-15T00:00:00.000Z"),
              description: "",
              currency: "USD",
              budget: null,
              createdBy: { toString: () => "owner-123" },
              createdAt: new Date("2026-01-01T00:00:00.000Z"),
              updatedAt: new Date("2026-01-01T00:00:00.000Z"),
            },
          ],
        };
      },
    };
  };
  const response = createResponse();

  try {
    await getMyTrips(
      { auth: { userId: "owner-123" } },
      response,
      (error) => {
        throw error;
      },
    );
  } finally {
    Trip.find = originalFind;
  }

  assert.deepEqual(query, { createdBy: "owner-123" });
  assert.equal(response.statusCode, 200);
  assert.equal(response.body.trips[0].id, "trip-123");
  assert.equal(response.body.trips[0].createdBy, "owner-123");
});

test("trip API requires authentication", async (context) => {
  const server = app.listen(0);
  await new Promise((resolve, reject) => {
    server.once("listening", resolve);
    server.once("error", reject);
  });
  context.after(() => new Promise((resolve) => server.close(resolve)));

  const response = await fetch(
    `http://127.0.0.1:${server.address().port}/api/trips`,
  );
  const body = await response.json();

  assert.equal(response.status, 401);
  assert.equal(body.error, "Authentication required.");
});
