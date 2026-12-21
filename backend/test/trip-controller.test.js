import assert from "node:assert/strict";
import test from "node:test";
import Trip from "../src/models/Trip.js";
import {
  createTrip,
  deleteTrip,
  getMyTrips,
  updateTrip,
} from "../src/controllers/trip.controller.js";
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
  assert.deepEqual(createdTrip.members, [
    { userId: "owner-123", role: "owner" },
  ]);
  assert.equal(response.body.trip.createdBy, "owner-123");
  assert.equal(response.body.trip.name, "Japan");
  assert.equal(response.body.trip.budget, null);
});

test("lists trips owned by or shared with the authenticated user", async () => {
  const originalFind = Trip.find;
  let query;
  Trip.find = (value) => {
    query = value;
    return {
      sort(sortOrder) {
        assert.deepEqual(sortOrder, { startDate: 1, createdAt: -1 });
        return {
          populate() {
            return this;
          },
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
              members: [{ userId: "owner-123", role: "owner" }],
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

  assert.deepEqual(query, {
    $or: [
      { createdBy: "owner-123" },
      { "members.userId": "owner-123" },
    ],
  });
  assert.equal(response.statusCode, 200);
  assert.equal(response.body.trips[0].id, "trip-123");
  assert.equal(response.body.trips[0].createdBy, "owner-123");
});

test("updates a valid owned trip and scopes update by creator", async () => {
  const originalFindOneAndUpdate = Trip.findOneAndUpdate;
  const id = "507f1f77bcf86cd799439011";
  let filter;
  Trip.findOneAndUpdate = async (query, changes, options) => {
    filter = query;
    assert.equal(changes.$set.name, "Updated trip");
    assert.equal(options.new, true);
    assert.equal(options.runValidators, true);
    return {
      id,
      ...changes.$set,
      createdBy: "owner-123",
      createdAt: new Date("2026-01-01T00:00:00.000Z"),
      updatedAt: new Date("2026-01-02T00:00:00.000Z"),
    };
  };
  const response = createResponse();

  try {
    await updateTrip(
      {
        params: { tripId: id },
        auth: { userId: "owner-123" },
        body: {
          name: "Updated trip",
          destination: "Osaka",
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
    Trip.findOneAndUpdate = originalFindOneAndUpdate;
  }

  assert.deepEqual(filter, {
    _id: id,
    $or: [
      { createdBy: "owner-123" },
      {
        members: {
          $elemMatch: {
            userId: "owner-123",
            role: { $in: ["owner", "manager"] },
          },
        },
      },
    ],
  });
  assert.equal(response.statusCode, 200);
  assert.equal(response.body.trip.name, "Updated trip");
});

test("returns not found when updating another user's trip", async () => {
  const originalFindOneAndUpdate = Trip.findOneAndUpdate;
  Trip.findOneAndUpdate = async () => null;
  const response = createResponse();

  try {
    await updateTrip(
      {
        params: { tripId: "507f1f77bcf86cd799439011" },
        auth: { userId: "not-owner" },
        body: {
          name: "Trip",
          destination: "Somewhere",
          startDate: "2026-07-10",
          endDate: "2026-07-11",
          currency: "USD",
        },
      },
      response,
      (error) => {
        throw error;
      },
    );
  } finally {
    Trip.findOneAndUpdate = originalFindOneAndUpdate;
  }

  assert.equal(response.statusCode, 404);
  assert.equal(response.body.error, "Trip not found.");
});

test("deletes only an owned trip", async () => {
  const originalFindOneAndDelete = Trip.findOneAndDelete;
  const id = "507f1f77bcf86cd799439011";
  let filter;
  Trip.findOneAndDelete = async (query) => {
    filter = query;
    return { id };
  };
  const response = createResponse();

  try {
    await deleteTrip(
      {
        params: { tripId: id },
        auth: { userId: "owner-123" },
      },
      response,
      (error) => {
        throw error;
      },
    );
  } finally {
    Trip.findOneAndDelete = originalFindOneAndDelete;
  }

  assert.deepEqual(filter, { _id: id, createdBy: "owner-123" });
  assert.equal(response.statusCode, 200);
});

test("returns not found when deleting another user's trip", async () => {
  const originalFindOneAndDelete = Trip.findOneAndDelete;
  Trip.findOneAndDelete = async () => null;
  const response = createResponse();

  try {
    await deleteTrip(
      {
        params: { tripId: "507f1f77bcf86cd799439011" },
        auth: { userId: "not-owner" },
      },
      response,
      (error) => {
        throw error;
      },
    );
  } finally {
    Trip.findOneAndDelete = originalFindOneAndDelete;
  }

  assert.equal(response.statusCode, 404);
  assert.equal(response.body.error, "Trip not found.");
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
