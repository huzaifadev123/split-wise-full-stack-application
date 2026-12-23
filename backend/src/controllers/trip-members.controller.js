import { z } from "zod";
import Trip from "../models/Trip.js";
import User from "../models/User.js";
import { emailSchema } from "../utils/common-validation.js";
import { objectIdSchema, parseWithSchema } from "../utils/zod-validation.js";
import { tripIdSchema } from "../utils/trip-validation.js";

const inviteBodySchema = z.object({
  email: emailSchema.optional(),
  emails: z.array(emailSchema).min(1).max(100).optional(),
}).refine(({ email, emails }) => Boolean(email || emails?.length), {
  message: "Choose at least one registered user to invite.",
  path: ["emails"],
});
const invitationResponseBodySchema = z.object({
  decision: z.enum(["accept", "reject"], {
    error: "Choose whether to accept or reject the invitation.",
  }),
});
const memberRoleBodySchema = z.object({
  role: z.enum(["manager", "treasurer", "member"], {
    error: "Role must be manager, treasurer, or member.",
  }),
});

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

function inviteeDetails(user, trip, currentUserId) {
  const userId = referenceId(user._id || user.id);
  const isMember =
    referenceId(trip.createdBy) === userId ||
    trip.members?.some((member) => referenceId(member.userId) === userId);
  const hasPendingInvitation = trip.invitations?.some(
    (invitation) =>
      referenceId(invitation.userId) === userId &&
      invitation.status === "pending",
  );
  const isSelf = userId === currentUserId;

  return {
    id: userId,
    email: user.email,
    fullName: user.fullName || "",
    username: user.username || "",
    profilePicture: user.profilePicture || null,
    available: !isMember && !hasPendingInvitation && !isSelf,
    unavailableReason: isSelf
      ? "This is your account"
      : isMember
        ? "Already a trip member"
        : hasPendingInvitation
          ? "Invitation already pending"
          : "",
  };
}

async function findManageableTrip(tripId, userId) {
  if (!tripIdSchema.safeParse(tripId).success) return { error: "not-found" };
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

    const users = await User.find({})
      .select("fullName username email profilePicture")
      .sort({ fullName: 1, username: 1 })
      .lean();
    const invitees = users.map((user) => inviteeDetails(user, trip, request.auth.userId));

    return response.status(200).json({ members, invitations, invitees });
  } catch (error) {
    return next(error);
  }
}

export async function inviteTripMember(request, response, next) {
  const { value, errors } = parseWithSchema(inviteBodySchema, request.body);
  if (Object.keys(errors).length > 0) {
    return response.status(400).json({
      error: "Validation failed.",
      details: errors,
    });
  }
  const emails = [...new Set([...(value.emails || []), ...(value.email ? [value.email] : [])])];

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

    const users = await User.find({ email: { $in: emails } }).select("_id email");
    const usersByEmail = new Map(users.map((user) => [user.email, user]));
    const results = [];
    const newInvitations = [];

    for (const email of emails) {
      const user = usersByEmail.get(email);
      if (!user) {
        results.push({ email, status: "skipped", reason: "No registered user has that email address." });
        continue;
      }

      const invitedUserId = referenceId(user._id);
      if (invitedUserId === request.auth.userId) {
        results.push({ email, status: "skipped", reason: "You cannot invite yourself." });
        continue;
      }
      if (result.trip.members?.some((member) => referenceId(member.userId) === invitedUserId)) {
        results.push({ email, status: "skipped", reason: "That user is already a trip member." });
        continue;
      }
      if (result.trip.invitations?.some(
        (invitation) =>
          referenceId(invitation.userId) === invitedUserId &&
          invitation.status === "pending",
      )) {
        results.push({ email, status: "skipped", reason: "An invitation is already pending." });
        continue;
      }

      result.trip.invitations.push({
        userId: user._id,
        email,
        invitedBy: request.auth.userId,
        status: "pending",
      });
      const invitation = result.trip.invitations.at(-1);
      newInvitations.push({
        id: referenceId(invitation._id),
        email,
        status: invitation.status,
      });
      results.push({ email, status: "sent" });
    }

    if (newInvitations.length > 0) await result.trip.save();
    if (newInvitations.length === 0) {
      return response.status(409).json({
        error: "No new invitations were sent.",
        results,
      });
    }

    return response.status(201).json({
      message: `${newInvitations.length} invitation${newInvitations.length === 1 ? "" : "s"} sent.`,
      invitations: newInvitations,
      results,
    });
  } catch (error) {
    return next(error);
  }
}

export async function respondToInvitation(request, response, next) {
  const { invitationId } = request.params;
  if (!objectIdSchema.safeParse(invitationId).success) {
    return response.status(404).json({ error: "Invitation not found." });
  }
  const { value, errors } = parseWithSchema(
    invitationResponseBodySchema,
    request.body,
  );
  if (Object.keys(errors).length > 0) {
    return response.status(400).json({
      error: "Validation failed.",
      details: errors,
    });
  }
  const { decision } = value;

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
  if (!tripIdSchema.safeParse(tripId).success) {
    return response.status(404).json({ error: "Trip not found." });
  }
  if (!objectIdSchema.safeParse(userId).success) {
    return response.status(404).json({ error: "Trip member not found." });
  }
  const { value, errors } = parseWithSchema(memberRoleBodySchema, request.body);
  if (Object.keys(errors).length > 0) {
    return response.status(400).json({
      error: "Validation failed.",
      details: errors,
    });
  }
  const { role } = value;

  try {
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
  if (!tripIdSchema.safeParse(tripId).success) {
    return response.status(404).json({ error: "Trip not found." });
  }
  if (!objectIdSchema.safeParse(userId).success) {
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
