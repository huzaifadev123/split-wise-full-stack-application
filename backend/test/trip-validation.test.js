import assert from "node:assert/strict";
import test from "node:test";
import { validateCreateTripInput } from "../src/utils/trip-validation.js";

test("normalizes valid trip fields and permits an optional budget", () => {
  const result = validateCreateTripInput({
    name: "  Summer trip ",
    destination: "  Kyoto ",
    startDate: "2026-07-10",
    endDate: "2026-07-15",
    description: "  Family holiday ",
    currency: "inr",
    budget: "1500.50",
  });

  assert.deepEqual(result.errors, {});
  assert.deepEqual(result.value, {
    name: "Summer trip",
    destination: "Kyoto",
    startDate: new Date("2026-07-10T00:00:00.000Z"),
    endDate: new Date("2026-07-15T00:00:00.000Z"),
    description: "Family holiday",
    currency: "INR",
    budget: 1500.5,
  });
});

test("rejects invalid dates and invalid budgets", () => {
  const result = validateCreateTripInput({
    name: "Trip",
    destination: "Somewhere",
    startDate: "2026-02-30",
    endDate: "2026-02-20",
    description: "",
    currency: "USD",
    budget: "-1",
  });

  assert.ok(result.errors.startDate);
  assert.ok(result.errors.budget);
});

test("rejects budgets below the minimum accepted by the trip model", () => {
  const result = validateCreateTripInput({
    name: "Trip",
    destination: "Somewhere",
    startDate: "2026-02-01",
    endDate: "2026-02-02",
    currency: "USD",
    budget: 0.001,
  });

  assert.ok(result.errors.budget);
});

test("rejects an end date before the start date", () => {
  const result = validateCreateTripInput({
    name: "Trip",
    destination: "Somewhere",
    startDate: "2026-02-02",
    endDate: "2026-02-01",
    currency: "USD",
  });

  assert.equal(result.errors.endDate, "Trip end date cannot be before its start date.");
});

test("requires trip name, destination, dates, and rejects unsupported currencies", () => {
  const result = validateCreateTripInput({
    name: "",
    destination: "",
    startDate: "",
    endDate: "",
    currency: "XYZ",
  });

  assert.deepEqual(Object.keys(result.errors).sort(), [
    "currency",
    "destination",
    "endDate",
    "name",
    "startDate",
  ]);
});

test("defaults currency to USD when it is omitted", () => {
  const result = validateCreateTripInput({
    name: "Trip",
    destination: "Somewhere",
    startDate: "2026-07-01",
    endDate: "2026-07-02",
  });

  assert.deepEqual(result.errors, {});
  assert.equal(result.value.currency, "USD");
  assert.equal(result.value.budget, null);
});
