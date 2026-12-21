import { z } from "zod";
import { objectIdSchema, parseWithSchema } from "./zod-validation.js";

export const tripIdSchema = objectIdSchema;
const dateOnlySchema = (message) =>
  z
    .string({ error: message })
    .regex(/^\d{4}-\d{2}-\d{2}$/, { error: message })
    .refine((value) => {
      const date = new Date(`${value}T00:00:00.000Z`);
      return (
        Number.isFinite(date.getTime()) &&
        date.toISOString().slice(0, 10) === value
      );
    }, { error: message })
    .transform((value) => new Date(`${value}T00:00:00.000Z`));

const tripInputSchema = z
  .object({
    name: z
      .string({
        error: "Trip name is required and must be 100 characters or fewer.",
      })
      .trim()
      .min(1, {
        error: "Trip name is required and must be 100 characters or fewer.",
      })
      .max(100, {
        error: "Trip name is required and must be 100 characters or fewer.",
      }),
    destination: z
      .string({
        error:
          "Destination is required and must be 100 characters or fewer.",
      })
      .trim()
      .min(1, {
        error:
          "Destination is required and must be 100 characters or fewer.",
      })
      .max(100, {
        error:
          "Destination is required and must be 100 characters or fewer.",
      }),
    startDate: dateOnlySchema("Enter a valid trip start date."),
    endDate: dateOnlySchema("Enter a valid trip end date."),
    description: z
      .string({ error: "Description must be 1000 characters or fewer." })
      .trim()
      .max(1000, {
        error: "Description must be 1000 characters or fewer.",
      })
      .default(""),
    currency: z.preprocess(
      (value) =>
        value === undefined || value === ""
          ? "USD"
          : typeof value === "string"
            ? value.trim().toUpperCase()
            : value,
      z.enum(["USD", "INR", "EUR", "GBP", "CAD", "AUD"], {
        error: "Choose a supported trip currency.",
      }),
    ),
    budget: z.preprocess(
      (value) => {
        if (value === undefined || value === null || value === "") return null;
        if (typeof value === "string" || typeof value === "number") {
          return Number(value);
        }
        return value;
      },
      z
        .number({
          error: "Budget must be at least 0.01 and no greater than 1 billion.",
        })
        .finite({
          error: "Budget must be at least 0.01 and no greater than 1 billion.",
        })
        .min(0.01, {
          error: "Budget must be at least 0.01 and no greater than 1 billion.",
        })
        .max(1_000_000_000, {
          error: "Budget must be at least 0.01 and no greater than 1 billion.",
        })
        .nullable()
        .default(null),
    ),
  })
  .superRefine((trip, context) => {
    if (trip.endDate < trip.startDate) {
      context.addIssue({
        code: "custom",
        path: ["endDate"],
        message: "Trip end date cannot be before its start date.",
      });
    }
  });

export function validateCreateTripInput(input = {}) {
  return parseWithSchema(tripInputSchema, input);
}
