import mongoose from "mongoose";
import Trip from "../models/Trip.js";
import User from "../models/User.js";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const assignableRoles = new Set(["manager", "treasurer", "member"]);

function referenceId(reference) {
  if (!reference) return "";
  if (reference._id) return reference._id.toString();
  if (typeof reference.id === "string") return reference.id;
  return reference.toString();
}

function roleFor(trip, userId) {
  if (referenceId(trip.createdBy) === userId) return "owner";
  return (
    trip.members?.find((member) => referenceId(member.userId) === userId)
      ?.role || null
  );
}

function memberDetails(member) {
  const user = member.userId;
  return {
    userId: referenceId(user),
    fullName: user?.fullName || "",
    username: user?.username || "",
    profilePicture: user?.profilePicture || null,
    role: member.role,
  };
}

function validId(value) {
  return mongoose.isValidObjectId(value);
}

async function findManageableTrip(tripId, userId) {
  if (!validId(tripId)) return { error: "not-found" };
  const trip = await Trip.findById(tripId);
  if (!trip) return { error: "not-found" };
  const role = roleFor(trip, userId);
  if (role !== "owner" && role !== "manager") return { error: "forbidden" };
  return { trip, role };
}

export async function getMyInvitations(request, response, next) {
  try {
    const trips = await Trip.find({
      invitations: {
        $elemMatch: {
          userId: request.auth.userId,
          status: "pending",
        },
      },
    })
      .populate("invitations.invitedBy", "fullName username")
      .lean();

    const invitations = trips.flatMap((trip) =>
      (trip.invitations || [])
        .filter(
          (invitation) =>
            referenceId(invitation.userId) === request.auth.userId &&
            invitation.status === "pending",
        )
        .map((invitation) => ({
          id: invitation._id.toString(),
          tripId: trip._id.toString(),
          tripName: trip.name,
          destination: trip.destination,
          invitedBy: invitation.invitedBy?.fullName || "Trip owner",
          createdAt: invitation.createdAt,
        })),
    );

    return response.status(200).json({ invitations });
  } catch (error) {
    return next(error);
  }
}

export async function getTripNotifications(request, response, next) {
  const userId = request.auth.userId;
  try {
    const trips = await Trip.find({
      invitations: {
        $elemMatch: {
          status: "declined",
          rejectionRecipients: userId,
          rejectionReadBy: { $ne: userId },
        },
      },
    }).lean();

    const pendingNotifications = trips.flatMap((trip) =>
      (trip.invitations || [])
        .filter(
          (invitation) =>
            invitation.status === "declined" &&
            invitation.rejectionRecipients?.some(
              (recipient) => referenceId(recipient) === userId,
            ) &&
            !invitation.rejectionReadBy?.some(
              (reader) => referenceId(reader) === userId,
            ),
        )
        .map((invitation) => ({
          trip,
          invitation,
          message: `${invitation.email} rejected your invitation to ${trip.name}.`,
        })),
    );

    const notifications = await Promise.all(
      pendingNotifications.map(async ({ trip, invitation, message }) => {
        const result = await Trip.updateOne(
          {
            _id: trip._id,
            invitations: {
              $elemMatch: {
                _id: invitation._id,
                status: "declined",
                rejectionRecipients: userId,
                rejectionReadBy: { $ne: userId },
              },
            },
          },
          { $addToSet: { "invitations.$.rejectionReadBy": userId } },
        );
        if (result.modifiedCount !== 1) return null;
        return {
          id: `${trip._id.toString()}:${invitation._id.toString()}`,
          tripId: trip._id.toString(),
          message,
          rejectedAt: invitation.rejectedAt,
        };
      }),
    );

    return response.status(200).json({
      notifications: notifications.filter(Boolean),
    });
  } catch (error) {
    return next(error);
  }
}

export async function getTripMembers(request, response, next) {
  try {
    const result = await findManageableTrip(
      request.params.tripId,
      request.auth.userId,
    );
    if (result.error === "not-found") {
      return response.status(404).json({ error: "Trip not found." });
    }
    if (result.error === "forbidden") {
      return response.status(403).json({ error: "You cannot manage this trip." });
    }

    const trip = await result.trip.populate(
      "members.userId",
      "fullName username profilePicture",
    );
    const members = (trip.members || []).map(memberDetails);
    if (!members.some((member) => member.userId === referenceId(trip.createdBy))) {
      members.unshift({
        userId: referenceId(trip.createdBy),
        fullName: "",
        username: "",
        profilePicture: null,
        role: "owner",
      });
    }

    const invitations = (trip.invitations || [])
      .filter((invitation) => invitation.status === "pending")
      .map((invitation) => ({
        id: referenceId(invitation._id),
        email: invitation.email,
        createdAt: invitation.createdAt,
      }));

    return response.status(200).json({ members, invitations });
  } catch (error) {
    return next(error);
  }
}

export async function inviteTripMember(request, response, next) {
  const email =
    typeof request.body?.email === "string"
      ? request.body.email.trim().toLowerCase()
      : "";
  if (email.length > 254 || !emailPattern.test(email)) {
    return response.status(400).json({
      error: "Enter a valid email address.",
      details: { email: "Enter a valid email address." },
    });
  }

  try {
    const result = await findManageableTrip(
      request.params.tripId,
      request.auth.userId,
    );
    if (result.error === "not-found") {
      return response.status(404).json({ error: "Trip not found." });
    }
    if (result.error === "forbidden") {
      return response.status(403).json({ error: "You cannot invite members to this trip." });
    }

    const user = await User.findOne({ email }).select("_id email");
    if (!user) {
      return response.status(404).json({
        error: "No registered user has that email address.",
      });
    }
    const invitedUserId = referenceId(user._id);
    if (invitedUserId === request.auth.userId) {
      return response.status(400).json({ error: "You cannot invite yourself." });
    }
    if (
      result.trip.members?.some(
        (member) => referenceId(member.userId) === invitedUserId,
      )
    ) {
      return response.status(409).json({ error: "That user is already a trip member." });
    }
    if (
      result.trip.invitations?.some(
        (invitation) =>
          referenceId(invitation.userId) === invitedUserId &&
          invitation.status === "pending",
      )
    ) {
      return response.status(409).json({ error: "An invitation is already pending." });
    }

    result.trip.invitations.push({
      userId: user._id,
      email,
      invitedBy: request.auth.userId,
      status: "pending",
    });
    await result.trip.save();
    const invitation = result.trip.invitations.at(-1);

    return response.status(201).json({
      message: "Invitation sent.",
      invitation: {
        id: referenceId(invitation._id),
        email,
        status: invitation.status,
      },
    });
  } catch (error) {
    return next(error);
  }
}

export async function respondToInvitation(request, response, next) {
  const { invitationId } = request.params;
  const decision = request.body?.decision;
  if (!validId(invitationId)) {
    return response.status(404).json({ error: "Invitation not found." });
  }
  if (decision !== "accept" && decision !== "reject") {
    return response.status(400).json({
      error: "Choose whether to accept or reject the invitation.",
    });
  }

  try {
    const trip = await Trip.findOne({
      invitations: {
        $elemMatch: {
          _id: invitationId,
          userId: request.auth.userId,
          status: "pending",
        },
      },
    });
    if (!trip) {
      return response.status(404).json({ error: "Invitation not found." });
    }

    const invitation = trip.invitations.find(
      (item) =>
        referenceId(item._id) === invitationId &&
        referenceId(item.userId) === request.auth.userId &&
        item.status === "pending",
    );
    if (!invitation) {
      return response.status(404).json({ error: "Invitation not found." });
    }

    if (decision === "accept") {
      if (
        trip.members?.some(
          (member) => referenceId(member.userId) === request.auth.userId,
        )
      ) {
        return response.status(409).json({ error: "You are already a trip member." });
      }
      trip.members.push({ userId: request.auth.userId, role: "member" });
      invitation.status = "accepted";
    } else {
      invitation.status = "declined";
      invitation.rejectedAt = new Date();
      invitation.rejectionRecipients = [
        ...new Set([
          referenceId(trip.createdBy),
          ...(trip.members || [])
            .filter((member) => member.role === "manager")
            .map((member) => referenceId(member.userId)),
        ]),
      ];
      invitation.rejectionReadBy = [];
    }
    await trip.save();

    return response.status(200).json({
      message:
        decision === "accept"
          ? "Invitation accepted."
          : "Invitation rejected.",
    });
  } catch (error) {
    return next(error);
  }
}

export async function updateTripMemberRole(request, response, next) {
  const { tripId, userId } = request.params;
  const role = request.body?.role;
  if (!validId(userId)) {
    return response.status(404).json({ error: "Trip member not found." });
  }
  if (!assignableRoles.has(role)) {
    return response.status(400).json({
      error: "Role must be manager, treasurer, or member.",
    });
  }

  try {
    if (!validId(tripId)) {
      return response.status(404).json({ error: "Trip not found." });
    }
    const trip = await Trip.findById(tripId);
    if (!trip) return response.status(404).json({ error: "Trip not found." });
    if (roleFor(trip, request.auth.userId) !== "owner") {
      return response.status(403).json({ error: "Only the trip owner can assign roles." });
    }
    if (referenceId(trip.createdBy) === userId) {
      return response.status(400).json({ error: "The trip owner role cannot be changed." });
    }
    const member = trip.members?.find(
      (item) => referenceId(item.userId) === userId,
    );
    if (!member) {
      return response.status(404).json({ error: "Trip member not found." });
    }
    member.role = role;
    await trip.save();
    return response.status(200).json({
      message: "Member role updated.",
      member: { userId, role },
    });
  } catch (error) {
    return next(error);
  }
}

export async function removeTripMember(request, response, next) {
  const { tripId, userId } = request.params;
  if (!validId(userId)) {
    return response.status(404).json({ error: "Trip member not found." });
  }

  try {
    const result = await findManageableTrip(tripId, request.auth.userId);
    if (result.error === "not-found") {
      return response.status(404).json({ error: "Trip not found." });
    }
    if (result.error === "forbidden") {
      return response.status(403).json({ error: "You cannot manage this trip." });
    }
    if (referenceId(result.trip.createdBy) === userId) {
      return response.status(400).json({ error: "The trip owner cannot be removed." });
    }

    const memberIndex = result.trip.members?.findIndex(
      (member) => referenceId(member.userId) === userId,
    );
    if (memberIndex === undefined || memberIndex < 0) {
      return response.status(404).json({ error: "Trip member not found." });
    }
    if (
      result.role === "manager" &&
      result.trip.members[memberIndex].role === "manager"
    ) {
      return response.status(403).json({
        error: "Only the trip owner can remove a manager.",
      });
    }

    result.trip.members.splice(memberIndex, 1);
    await result.trip.save();
    return response.status(200).json({ message: "Member removed from trip." });
  } catch (error) {
    return next(error);
  }
}
