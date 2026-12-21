import assert from "node:assert/strict";
import test from "node:test";
import mongoose from "mongoose";
import Contribution from "../src/models/Contribution.js";
import Trip from "../src/models/Trip.js";
import {
  createTripContribution,
  getTripContributions,
} from "../src/controllers/contribution.controller.js";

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

const id = () => new mongoose.Types.ObjectId().toString();

test("manager can record a cent-accurate contribution for a trip member", async () => {
  const ownerId = id();
  const managerId = id();
  const memberId = id();
  const tripId = id();
  const trip = {
    _id: tripId,
    createdBy: ownerId,
    members: [
      { userId: ownerId, role: "owner" },
      { userId: managerId, role: "manager" },
      { userId: memberId, role: "member" },
    ],
  };
  const originalFindById = Trip.findById;
  const originalCreate = Contribution.create;
  Trip.findById = async () => trip;
  let saved;
  Contribution.create = async (value) => {
    saved = value;
    return {
      _id: id(),
      ...value,
      note: value.note,
      createdAt: new Date("2026-12-21T00:00:00.000Z"),
    };
  };
  const response = createResponse();

  try {
    await createTripContribution(
      {
        params: { tripId },
        auth: { userId: managerId },
        body: { memberId, amount: "12.35", note: "Cash" },
      },
      response,
      (error) => {
        throw error;
      },
    );
  } finally {
    Trip.findById = originalFindById;
    Contribution.create = originalCreate;
  }

  assert.equal(response.statusCode, 201);
  assert.equal(saved.tripId, trip._id);
  assert.equal(saved.memberId, memberId);
  assert.equal(saved.recordedBy, managerId);
  assert.equal(saved.amountMinorUnits, 1235);
  assert.equal(response.body.contribution.amount, 12.35);
});

test("trip members cannot record contributions unless their role allows it", async () => {
  const ownerId = id();
  const memberId = id();
  const tripId = id();
  const originalFindById = Trip.findById;
  const originalCreate = Contribution.create;
  Trip.findById = async () => ({
    _id: tripId,
    createdBy: ownerId,
    members: [
      { userId: ownerId, role: "owner" },
      { userId: memberId, role: "member" },
    ],
  });
  Contribution.create = async () => {
    assert.fail("Members with read-only access must not create records.");
  };
  const response = createResponse();

  try {
    await createTripContribution(
      {
        params: { tripId },
        auth: { userId: memberId },
        body: { memberId, amount: 10 },
      },
      response,
      (error) => {
        throw error;
      },
    );
  } finally {
    Trip.findById = originalFindById;
    Contribution.create = originalCreate;
  }

  assert.equal(response.statusCode, 403);
  assert.equal(response.body.error, "You cannot record contributions for this trip.");
});

test("contribution validation rejects precision beyond currency minor units", async () => {
  const originalFindById = Trip.findById;
  Trip.findById = async () => {
    assert.fail("Invalid contribution should fail before database access.");
  };
  const response = createResponse();

  try {
    await createTripContribution(
      {
        params: { tripId: id() },
        auth: { userId: id() },
        body: { memberId: id(), amount: "2.345" },
      },
      response,
      (error) => {
        throw error;
      },
    );
  } finally {
    Trip.findById = originalFindById;
  }

  assert.equal(response.statusCode, 400);
  assert.equal(response.body.error, "Validation failed.");
  assert.ok(response.body.details.amount);
});

test("trip members can view history and totals grouped by member", async () => {
  const ownerId = id();
  const memberId = id();
  const viewerId = id();
  const tripId = id();
  const firstContributionId = id();
  const secondContributionId = id();
  const owner = { _id: ownerId, fullName: "Trip Owner", username: "owner" };
  const member = { _id: memberId, fullName: "Trip Member", username: "member" };
  const trip = {
    _id: tripId,
    createdBy: owner,
    currency: "INR",
    members: [
      { userId: owner, role: "owner" },
      { userId: member, role: "member" },
      { userId: { ...member, _id: viewerId, username: "viewer" }, role: "member" },
    ],
  };
  const contributions = [
    {
      _id: firstContributionId,
      memberId: member,
      recordedBy: owner,
      amountMinorUnits: 1250,
      note: "Advance",
      createdAt: new Date("2026-12-20T09:00:00.000Z"),
    },
    {
      _id: secondContributionId,
      memberId: member,
      recordedBy: owner,
      amountMinorUnits: 50,
      note: "",
      createdAt: new Date("2026-12-21T09:00:00.000Z"),
    },
  ];
  const originalTripFindById = Trip.findById;
  const originalContributionFind = Contribution.find;
  Trip.findById = () => ({ populate: async () => trip });
  Contribution.find = (query) => {
    assert.deepEqual(query, { tripId });
    return {
      sort(sort) {
        assert.deepEqual(sort, { createdAt: -1 });
        return {
          populate() {
            return this;
          },
          lean: async () => contributions,
        };
      },
    };
  };
  const response = createResponse();

  try {
    await getTripContributions(
      { params: { tripId }, auth: { userId: viewerId } },
      response,
      (error) => {
        throw error;
      },
    );
  } finally {
    Trip.findById = originalTripFindById;
    Contribution.find = originalContributionFind;
  }

  assert.equal(response.statusCode, 200);
  assert.equal(response.body.currency, "INR");
  assert.equal(response.body.canRecord, false);
  assert.equal(response.body.members.find((item) => item.id === memberId).total, 13);
  assert.equal(response.body.members.find((item) => item.id === ownerId).total, 0);
  assert.equal(response.body.contributions.length, 2);
  assert.equal(response.body.contributions[0].amount, 12.5);
});
