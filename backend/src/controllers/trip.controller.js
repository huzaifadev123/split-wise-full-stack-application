import Trip from "../models/Trip.js";
import { validateCreateTripInput } from "../utils/trip-validation.js";

function publicTrip(trip) {
  return {
    id: trip.id,
    name: trip.name,
    destination: trip.destination,
    startDate: trip.startDate,
    endDate: trip.endDate,
    description: trip.description,
    currency: trip.currency,
    budget: trip.budget,
    createdBy: trip.createdBy,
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
    });

    return response.status(201).json({
      message: "Trip created successfully.",
      trip: publicTrip(trip),
    });
  } catch (error) {
    return next(error);
  }
}

export async function getMyTrips(request, response, next) {
  try {
    const trips = await Trip.find({ createdBy: request.auth.userId })
      .sort({ startDate: 1, createdAt: -1 })
      .lean();

    return response.status(200).json({
      trips: trips.map((trip) => ({
        id: trip._id.toString(),
        name: trip.name,
        destination: trip.destination,
        startDate: trip.startDate,
        endDate: trip.endDate,
        description: trip.description,
        currency: trip.currency,
        budget: trip.budget,
        createdBy: trip.createdBy.toString(),
        createdAt: trip.createdAt,
        updatedAt: trip.updatedAt,
      })),
    });
  } catch (error) {
    return next(error);
  }
}
