import { z } from "zod";

export const objectIdSchema = z
  .string()
  .regex(/^[a-f\d]{24}$/i, { error: "Invalid identifier." });

export function parseWithSchema(schema, input, { unknownKeyMessage } = {}) {
  const result = schema.safeParse(input);
  if (result.success) {
    return { value: result.data, errors: {} };
  }

  const errors = {};
  for (const issue of result.error.issues) {
    if (issue.code === "unrecognized_keys") {
      for (const key of issue.keys) {
        errors[key] ??= unknownKeyMessage || issue.message;
      }
      continue;
    }

    const key = issue.path[0] || "body";
    errors[key] ??= issue.message;
  }

  return { value: {}, errors };
}
