import { z } from "zod";
import Contribution from "../models/Contribution.js";
import Trip from "../models/Trip.js";
import { parseWithSchema } from "../utils/zod-validation.js";
import { tripIdSchema } from "../utils/trip-validation.js";
import { uploadContributionImage } from "../services/cloudinary.js";

const paymentModes = ["online", "cash", "card", "bank_transfer", "upi"];

const contributionBodySchema = z.strictObject({
  memberId: z.string().regex(/^[a-f\d]{24}$/i, {
    error: "Select a valid trip member.",
  }),
  amount: z
    .union([
      z.number().finite(),
      z.string().regex(/^\d+(?:\.\d{1,2})?$/, {
        error: "Amount must be positive with no more than 2 decimal places.",
      }),
    ])
    .transform(Number)
    .pipe(
      z
        .number()
        .finite()
        .min(0.01, { error: "Amount must be at least 0.01." })
        .max(1_000_000_000, {
          error: "Amount must be no greater than 1 billion.",
        })
        .refine((value) => Number.isSafeInteger(Math.round(value * 100)), {
          error: "Amount must have no more than 2 decimal places.",
        })
        .refine(
          (value) => Math.abs(value * 100 - Math.round(value * 100)) < 1e-7,
          { error: "Amount must have no more than 2 decimal places." },
        ),
    ),
  note: z
    .string({ error: "Note must be 500 characters or fewer." })
    .trim()
    .max(500, { error: "Note must be 500 characters or fewer." })
    .default(""),
  date: z
    .string({ error: "Choose a valid contribution date." })
    .regex(/^\d{4}-\d{2}-\d{2}$/, {
      error: "Choose a valid contribution date.",
    })
    .refine((value) => {
      const date = new Date(`${value}T00:00:00.000Z`);
      return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
    }, { error: "Choose a valid contribution date." })
    .transform((value) => new Date(`${value}T00:00:00.000Z`))
    .optional(),
  paymentMode: z.enum(paymentModes, {
    error: "Choose a valid payment mode.",
  }).default("online"),
});

function dateOnly(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString().slice(0, 10);
}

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

function isTripMember(trip, userId) {
  return roleFor(trip, userId) !== null;
}

function publicContribution(contribution) {
  return {
    id: referenceId(contribution._id),
    member: {
      id: referenceId(contribution.memberId),
      fullName: contribution.memberId?.fullName || "",
      username: contribution.memberId?.username || "",
    },
    recordedBy: {
      id: referenceId(contribution.recordedBy),
      fullName: contribution.recordedBy?.fullName || "",
      username: contribution.recordedBy?.username || "",
    },
    amount: contribution.amountMinorUnits / 100,
    note: contribution.note,
    paymentMode: contribution.paymentMode || "online",
    imageUrl: contribution.imageUrl || null,
    date: dateOnly(contribution.contributionDate || contribution.createdAt),
    createdAt: contribution.createdAt,
  };
}

export async function getTripContributions(request, response, next) {
  const { tripId } = request.params;
  if (!tripIdSchema.safeParse(tripId).success) {
    return response.status(404).json({ error: "Trip not found." });
  }

  try {
    const trip = await Trip.findById(tripId).populate(
      "members.userId",
      "fullName username",
    );
    if (!trip) return response.status(404).json({ error: "Trip not found." });
    if (!isTripMember(trip, request.auth.userId)) {
      return response.status(404).json({ error: "Trip not found." });
    }

    const memberMap = new Map();
    const members = (trip.members || []).map((member) => {
      const id = referenceId(member.userId);
      const details = {
        id,
        fullName: member.userId?.fullName || "",
        username: member.userId?.username || "",
        role: member.role,
      };
      memberMap.set(id, details);
      return details;
    });

    const ownerId = referenceId(trip.createdBy);
    if (!memberMap.has(ownerId)) {
      const owner = trip.createdBy;
      const details = {
        id: ownerId,
        fullName: owner?.fullName || "",
        username: owner?.username || "",
        role: "owner",
      };
      members.unshift(details);
      memberMap.set(ownerId, details);
    }

    const contributions = await Contribution.find({ tripId })
      .sort({ createdAt: -1 })
      .populate("memberId", "fullName username")
      .populate("recordedBy", "fullName username")
      .lean();

    const totals = new Map(members.map((member) => [member.id, 0]));
    for (const contribution of contributions) {
      const memberId = referenceId(contribution.memberId);
      totals.set(
        memberId,
        (totals.get(memberId) || 0) + contribution.amountMinorUnits,
      );
    }

    return response.status(200).json({
      currency: trip.currency,
      canRecord: ["owner", "manager", "treasurer", "member"].includes(
        roleFor(trip, request.auth.userId),
      ),
      members: members.map((member) => ({
        ...member,
        total: (totals.get(member.id) || 0) / 100,
      })),
      contributions: contributions.map(publicContribution),
    });
  } catch (error) {
    return next(error);
  }
}

export async function createTripContribution(request, response, next) {
  const { tripId } = request.params;
  if (!tripIdSchema.safeParse(tripId).success) {
    return response.status(404).json({ error: "Trip not found." });
  }

  const { value, errors } = parseWithSchema(
    contributionBodySchema,
    request.body,
  );
  if (Object.keys(errors).length > 0) {
    return response.status(400).json({
      error: "Validation failed.",
      details: errors,
    });
  }

  try {
    const trip = await Trip.findById(tripId);
    if (!trip || !isTripMember(trip, request.auth.userId)) {
      return response.status(404).json({ error: "Trip not found." });
    }
    if (
      !["owner", "manager", "treasurer", "member"].includes(
        roleFor(trip, request.auth.userId),
      )
    ) {
      return response.status(403).json({
        error: "You cannot record contributions for this trip.",
      });
    }

    const memberId = value.memberId;
    const recorderRole = roleFor(trip, request.auth.userId);
    if (
      recorderRole !== "owner" &&
      recorderRole !== "manager" &&
      memberId !== request.auth.userId
    ) {
      return response.status(403).json({
        error: "Treasurers and members can only record contributions for themselves.",
      });
    }

    const isMember =
      memberId === referenceId(trip.createdBy) ||
      trip.members?.some(
        (member) => referenceId(member.userId) === memberId,
      );
    if (!isMember) {
      return response.status(400).json({
        error: "Contribution must belong to a member of this trip.",
        details: { memberId: "Select a valid trip member." },
      });
    }

    if (request.file && !["image/jpeg", "image/png", "image/webp", "image/avif"].includes(request.file.mimetype)) {
      return response.status(400).json({
        error: "Image must be a JPEG, PNG, WebP, or AVIF file.",
      });
    }

    const uploadedImage = request.file
      ? await uploadContributionImage(request.file.buffer)
      : null;
    const contribution = await Contribution.create({
      tripId: trip._id,
      memberId,
      recordedBy: request.auth.userId,
      amountMinorUnits: Math.round(value.amount * 100),
      note: value.note,
      contributionDate: value.date || new Date(),
      paymentMode: value.paymentMode,
      imageUrl: uploadedImage?.secureUrl || null,
      imagePublicId: uploadedImage?.publicId || null,
    });

    return response.status(201).json({
      message: "Contribution recorded.",
      contribution: publicContribution(contribution),
    });
  } catch (error) {
    return next(error);
  }
}
