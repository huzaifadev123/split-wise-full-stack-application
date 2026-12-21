import assert from "node:assert/strict";
import test from "node:test";
import mongoose from "mongoose";
import Trip from "../src/models/Trip.js";
import User from "../src/models/User.js";
import {
  getTripNotifications,
  inviteTripMember,
  respondToInvitation,
  updateTripMemberRole,
} from "../src/controllers/trip-members.controller.js";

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

test("owner can invite an existing account by normalized email", async () => {
  const ownerId = id();
  const inviteeId = id();
  const tripId = id();
  const trip = {
    _id: tripId,
    createdBy: ownerId,
    members: [{ userId: ownerId, role: "owner" }],
    invitations: [],
    save: async () => {},
  };
  const originalFindById = Trip.findById;
  const originalFindOne = User.findOne;
  Trip.findById = async () => trip;
  User.findOne = (query) => {
    assert.deepEqual(query, { email: "member@example.com" });
    return {
      select: async () => ({ _id: inviteeId, email: "member@example.com" }),
    };
  };
  const response = createResponse();

  try {
    await inviteTripMember(
      {
        params: { tripId },
        auth: { userId: ownerId },
        body: { email: " Member@Example.com " },
      },
      response,
      (error) => {
        throw error;
      },
    );
  } finally {
    Trip.findById = originalFindById;
    User.findOne = originalFindOne;
  }

  assert.equal(response.statusCode, 201);
  assert.equal(response.body.invitation.email, "member@example.com");
  assert.equal(trip.invitations[0].userId, inviteeId);
  assert.equal(trip.invitations[0].status, "pending");
});

test("invite endpoint validates email with Zod before querying users", async () => {
  const response = createResponse();

  await inviteTripMember(
    {
      params: { tripId: id() },
      auth: { userId: id() },
      body: { email: "not-an-email" },
    },
    response,
    (error) => {
      throw error;
    },
  );

  assert.equal(response.statusCode, 400);
  assert.equal(response.body.error, "Validation failed.");
  assert.equal(response.body.details.email, "Enter a valid email address.");
});

test("only the invited account can accept an invitation", async () => {
  const ownerId = id();
  const inviteeId = id();
  const otherUserId = id();
  const invitationId = id();
  const trip = {
    createdBy: ownerId,
    members: [{ userId: ownerId, role: "owner" }],
    invitations: [
      {
        _id: invitationId,
        userId: inviteeId,
        status: "pending",
      },
    ],
    save: async () => {},
  };
  const originalFindOne = Trip.findOne;
  Trip.findOne = async () => trip;
  const response = createResponse();

  try {
    await respondToInvitation(
      {
        params: { invitationId },
        auth: { userId: otherUserId },
        body: { decision: "accept" },
      },
      response,
      (error) => {
        throw error;
      },
    );
  } finally {
    Trip.findOne = originalFindOne;
  }

  assert.equal(response.statusCode, 404);
  assert.equal(trip.members.length, 1);
  assert.equal(trip.invitations[0].status, "pending");
});

test("accepting an invitation adds the user as a regular member", async () => {
  const ownerId = id();
  const inviteeId = id();
  const invitationId = id();
  const trip = {
    createdBy: ownerId,
    members: [{ userId: ownerId, role: "owner" }],
    invitations: [
      {
        _id: invitationId,
        userId: inviteeId,
        status: "pending",
      },
    ],
    save: async () => {},
  };
  const originalFindOne = Trip.findOne;
  Trip.findOne = async () => trip;
  const response = createResponse();

  try {
    await respondToInvitation(
      {
        params: { invitationId },
        auth: { userId: inviteeId },
        body: { decision: "accept" },
      },
      response,
      (error) => {
        throw error;
      },
    );
  } finally {
    Trip.findOne = originalFindOne;
  }

  assert.equal(response.statusCode, 200);
  assert.deepEqual(trip.members[1], { userId: inviteeId, role: "member" });
  assert.equal(trip.invitations[0].status, "accepted");
});

test("rejecting an invitation records the decision without joining the trip", async () => {
  const ownerId = id();
  const managerId = id();
  const inviteeId = id();
  const invitationId = id();
  const trip = {
    createdBy: ownerId,
    members: [
      { userId: ownerId, role: "owner" },
      { userId: managerId, role: "manager" },
    ],
    invitations: [
      {
        _id: invitationId,
        userId: inviteeId,
        status: "pending",
      },
    ],
    save: async () => {},
  };
  const originalFindOne = Trip.findOne;
  Trip.findOne = async () => trip;
  const response = createResponse();

  try {
    await respondToInvitation(
      {
        params: { invitationId },
        auth: { userId: inviteeId },
        body: { decision: "reject" },
      },
      response,
      (error) => {
        throw error;
      },
    );
  } finally {
    Trip.findOne = originalFindOne;
  }

  assert.equal(response.statusCode, 200);
  assert.equal(trip.invitations[0].status, "declined");
  assert.equal(trip.members.length, 2);
  assert.equal(trip.invitations[0].rejectedAt instanceof Date, true);
  assert.deepEqual(trip.invitations[0].rejectionRecipients, [
    ownerId,
    managerId,
  ]);
  assert.deepEqual(trip.invitations[0].rejectionReadBy, []);
});

test("owner and managers receive a rejection notification only once", async () => {
  const ownerId = id();
  const managerId = id();
  const tripId = id();
  const invitationId = id();
  const rejectedAt = new Date("2026-12-21T00:00:00.000Z");
  const trip = {
    _id: tripId,
    name: "Kyoto",
    invitations: [
      {
        _id: invitationId,
        email: "guest@example.com",
        status: "declined",
        rejectedAt,
        rejectionRecipients: [ownerId, managerId],
        rejectionReadBy: [],
      },
    ],
  };
  const originalFind = Trip.find;
  const originalUpdateOne = Trip.updateOne;
  let filter;
  let updateCalls = 0;
  Trip.find = (query) => {
    filter = query;
    return { lean: async () => [trip] };
  };
  Trip.updateOne = async (updateFilter) => {
    assert.deepEqual(updateFilter.invitations.$elemMatch, {
      _id: invitationId,
      status: "declined",
      rejectionRecipients: managerId,
      rejectionReadBy: { $ne: managerId },
    });
    updateCalls += 1;
    return { modifiedCount: updateCalls === 1 ? 1 : 0 };
  };
  const response = createResponse();
  const secondResponse = createResponse();

  try {
    await getTripNotifications(
      { auth: { userId: managerId } },
      response,
      (error) => {
        throw error;
      },
    );
    await getTripNotifications(
      { auth: { userId: managerId } },
      secondResponse,
      (error) => {
        throw error;
      },
    );
  } finally {
    Trip.find = originalFind;
    Trip.updateOne = originalUpdateOne;
  }

  assert.deepEqual(filter, {
    invitations: {
      $elemMatch: {
        status: "declined",
        rejectionRecipients: managerId,
        rejectionReadBy: { $ne: managerId },
      },
    },
  });
  assert.equal(response.statusCode, 200);
  assert.deepEqual(response.body.notifications, [
    {
      id: `${tripId}:${invitationId}`,
      tripId,
      message: "guest@example.com rejected your invitation to Kyoto.",
      rejectedAt,
    },
  ]);
  assert.deepEqual(secondResponse.body.notifications, []);
});

test("the owner can assign the treasurer role to an accepted member", async () => {
  const ownerId = id();
  const memberId = id();
  const tripId = id();
  const trip = {
    createdBy: ownerId,
    members: [
      { userId: ownerId, role: "owner" },
      { userId: memberId, role: "member" },
    ],
    save: async () => {},
  };
  const originalFindById = Trip.findById;
  Trip.findById = async () => trip;
  const response = createResponse();

  try {
    await updateTripMemberRole(
      {
        params: { tripId, userId: memberId },
        auth: { userId: ownerId },
        body: { role: "treasurer" },
      },
      response,
      (error) => {
        throw error;
      },
    );
  } finally {
    Trip.findById = originalFindById;
  }

  assert.equal(response.statusCode, 200);
  assert.equal(trip.members[1].role, "treasurer");
  assert.deepEqual(response.body.member, { userId: memberId, role: "treasurer" });
});

test("a manager cannot assign member roles", async () => {
  const ownerId = id();
  const managerId = id();
  const memberId = id();
  const tripId = id();
  const trip = {
    createdBy: ownerId,
    members: [
      { userId: ownerId, role: "owner" },
      { userId: managerId, role: "manager" },
      { userId: memberId, role: "member" },
    ],
    save: async () => {
      assert.fail("Unauthorized role changes must not be saved.");
    },
  };
  const originalFindById = Trip.findById;
  Trip.findById = async () => trip;
  const response = createResponse();

  try {
    await updateTripMemberRole(
      {
        params: { tripId, userId: memberId },
        auth: { userId: managerId },
        body: { role: "treasurer" },
      },
      response,
      (error) => {
        throw error;
      },
    );
  } finally {
    Trip.findById = originalFindById;
  }

  assert.equal(response.statusCode, 403);
  assert.equal(trip.members[2].role, "member");
});

test("member role endpoint validates role values before database access", async () => {
  const response = createResponse();

  await updateTripMemberRole(
    {
      params: { tripId: id(), userId: id() },
      auth: { userId: id() },
      body: { role: "admin" },
    },
    response,
    (error) => {
      throw error;
    },
  );

  assert.equal(response.statusCode, 400);
  assert.equal(response.body.error, "Validation failed.");
  assert.equal(
    response.body.details.role,
    "Role must be manager, treasurer, or member.",
  );
});
