import Trip from "../models/Trip.js";
import mongoose from "mongoose";
import { validateCreateTripInput } from "../utils/trip-validation.js";

function referenceId(reference) {
  if (!reference) return "";
  if (reference._id) return reference._id.toString();
  if (typeof reference.id === "string") return reference.id;
  return reference.toString();
}

function publicTrip(trip, userId) {
  const createdBy = referenceId(trip.createdBy);
  const members = (trip.members || []).map((member) => {
    const user = member.userId;
    return {
      userId: referenceId(user),
      fullName: user?.fullName || "",
      username: user?.username || "",
      profilePicture: user?.profilePicture || null,
      role: member.role,
    };
  });

  if (!members.some((member) => member.userId === createdBy)) {
    const owner = trip.createdBy;
    members.unshift({
      userId: createdBy,
      fullName: owner?.fullName || "",
      username: owner?.username || "",
      profilePicture: owner?.profilePicture || null,
      role: "owner",
    });
  }

  return {
    id: trip.id,
    name: trip.name,
    destination: trip.destination,
    startDate: trip.startDate,
    endDate: trip.endDate,
    description: trip.description,
    currency: trip.currency,
    budget: trip.budget,
    createdBy,
    members,
    currentUserRole:
      createdBy === userId
        ? "owner"
        : members.find((member) => member.userId === userId)?.role || null,
    createdAt: trip.createdAt,
    updatedAt: trip.updatedAt,
  };
}

export async function createTrip(request, response, next) {
  const { value, errors } = validateCreateTripInput(request.body);
  if (Object.keys(errors).length > 0) {
    return response.status(400).json({
      error: "Validation failed.",
      details: errors,
    });
  }

  try {
    const trip = await Trip.create({
      ...value,
      createdBy: request.auth.userId,
      members: [{ userId: request.auth.userId, role: "owner" }],
    });

    return response.status(201).json({
      message: "Trip created successfully.",
      trip: publicTrip(trip, request.auth.userId),
    });
  } catch (error) {
    return next(error);
  }
}

export async function getMyTrips(request, response, next) {
  try {
    const trips = await Trip.find({
      $or: [
        { createdBy: request.auth.userId },
        { "members.userId": request.auth.userId },
      ],
    })
      .sort({ startDate: 1, createdAt: -1 })
      .populate("members.userId", "fullName username profilePicture")
      .populate("createdBy", "fullName username profilePicture")
      .lean();

    return response.status(200).json({
      trips: trips.map((trip) => ({
        ...publicTrip(trip, request.auth.userId),
        id: trip._id.toString(),
      })),
    });
  } catch (error) {
    return next(error);
  }
}

export async function updateTrip(request, response, next) {
  const { value, errors } = validateCreateTripInput(request.body);
  if (Object.keys(errors).length > 0) {
    return response.status(400).json({
      error: "Validation failed.",
      details: errors,
    });
  }

  if (!mongoose.isValidObjectId(request.params.tripId)) {
    return response.status(404).json({ error: "Trip not found." });
  }

  try {
    const trip = await Trip.findOneAndUpdate(
      {
        _id: request.params.tripId,
        $or: [
          { createdBy: request.auth.userId },
          {
            members: {
              $elemMatch: {
                userId: request.auth.userId,
                role: { $in: ["owner", "manager"] },
              },
            },
          },
        ],
      },
      { $set: value },
      { new: true, runValidators: true },
    );
    if (!trip) {
      return response.status(404).json({ error: "Trip not found." });
    }

    return response.status(200).json({
      message: "Trip updated successfully.",
      trip: publicTrip(trip, request.auth.userId),
    });
  } catch (error) {
    return next(error);
  }
}

export async function deleteTrip(request, response, next) {
  if (!mongoose.isValidObjectId(request.params.tripId)) {
    return response.status(404).json({ error: "Trip not found." });
  }

  try {
    const trip = await Trip.findOneAndDelete({
      _id: request.params.tripId,
      createdBy: request.auth.userId,
    });
    if (!trip) {
      return response.status(404).json({ error: "Trip not found." });
    }

    return response.status(200).json({ message: "Trip deleted successfully." });
  } catch (error) {
    return next(error);
  }
}
