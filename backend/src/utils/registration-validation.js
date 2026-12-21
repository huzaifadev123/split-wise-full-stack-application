import { z } from "zod";
import { emailSchema, usernameSchema } from "./common-validation.js";
import { parseWithSchema } from "./zod-validation.js";

const passwordSchema = z
  .string({ error: "Password must be at least 8 characters and no more than 72 bytes." })
  .refine((value) => Array.from(value).length >= 8, {
    error: "Password must be at least 8 characters and no more than 72 bytes.",
  })
  .refine((value) => Buffer.byteLength(value, "utf8") <= 72, {
    error: "Password must be at least 8 characters and no more than 72 bytes.",
  });

export const registrationSchema = z.object({
  fullName: z
    .string({ error: "Enter a full name of up to 100 characters." })
    .trim()
    .min(1, { error: "Enter a full name of up to 100 characters." })
    .max(100, { error: "Enter a full name of up to 100 characters." }),
  username: usernameSchema,
  email: emailSchema,
  password: passwordSchema,
});

export function validateRegistrationInput(input = {}) {
  return parseWithSchema(registrationSchema, input);
}
