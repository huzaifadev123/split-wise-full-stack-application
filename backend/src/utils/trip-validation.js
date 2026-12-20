const supportedCurrencies = new Set(["USD", "INR", "EUR", "GBP", "CAD", "AUD"]);
const dateOnlyPattern = /^\d{4}-\d{2}-\d{2}$/;

function isValidDateOnly(value) {
  if (typeof value !== "string" || !dateOnlyPattern.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return (
    Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
  );
}

export function validateCreateTripInput(input = {}) {
  const errors = {};
  const value = {};

  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return {
      value,
      errors: { body: "Trip details must be sent as an object." },
    };
  }

  const name = typeof input.name === "string" ? input.name.trim() : "";
  const destination =
    typeof input.destination === "string" ? input.destination.trim() : "";
  const description =
    typeof input.description === "string" ? input.description.trim() : "";

  if (!name || name.length > 100) {
    errors.name = "Trip name is required and must be 100 characters or fewer.";
  } else {
    value.name = name;
  }

  if (!destination || destination.length > 100) {
    errors.destination =
      "Destination is required and must be 100 characters or fewer.";
  } else {
    value.destination = destination;
  }

  if (!isValidDateOnly(input.startDate)) {
    errors.startDate = "Enter a valid trip start date.";
  } else {
    value.startDate = new Date(`${input.startDate}T00:00:00.000Z`);
  }
  if (!isValidDateOnly(input.endDate)) {
    errors.endDate = "Enter a valid trip end date.";
  } else {
    value.endDate = new Date(`${input.endDate}T00:00:00.000Z`);
  }
  if (value.startDate && value.endDate && value.endDate < value.startDate) {
    errors.endDate = "Trip end date cannot be before its start date.";
  }

  if (description.length > 1000) {
    errors.description = "Description must be 1000 characters or fewer.";
  } else {
    value.description = description;
  }

  const currency =
    input.currency === undefined || input.currency === ""
      ? "USD"
      : typeof input.currency === "string"
        ? input.currency.trim().toUpperCase()
        : "";
  if (!supportedCurrencies.has(currency)) {
    errors.currency = "Choose a supported trip currency.";
  } else {
    value.currency = currency;
  }

  if (
    input.budget !== undefined &&
    input.budget !== null &&
    input.budget !== ""
  ) {
    const budget =
      typeof input.budget === "number" || typeof input.budget === "string"
        ? Number(input.budget)
        : Number.NaN;
    if (
      !Number.isFinite(budget) ||
      budget < 0.01 ||
      budget > 1_000_000_000
    ) {
      errors.budget =
        "Budget must be at least 0.01 and no greater than 1 billion.";
    } else {
      value.budget = budget;
    }
  } else {
    value.budget = null;
  }

  return { value, errors };
}
