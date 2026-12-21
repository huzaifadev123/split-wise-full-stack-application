import { z } from "zod";
import { emailSchema, usernameSchema } from "./common-validation.js";
import { parseWithSchema } from "./zod-validation.js";

const passwordSchema = z
  .string({ error: "Enter a valid password." })
  .min(1, { error: "Enter a valid password." })
  .refine((value) => Buffer.byteLength(value, "utf8") <= 72, {
    error: "Enter a valid password.",
  });

export const loginSchema = z.object({
  identifier: z
    .string({ error: "Enter a valid email address or username." })
    .trim()
    .toLowerCase()
    .superRefine((identifier, context) => {
      const schema = identifier.includes("@") ? emailSchema : usernameSchema;
      if (!schema.safeParse(identifier).success) {
        context.addIssue({
          code: "custom",
          message: "Enter a valid email address or username.",
        });
      }
    }),
  password: passwordSchema,
});

export const forgotPasswordSchema = z.object({ email: emailSchema });

const resetPasswordSchema = z.object({
  email: emailSchema,
  otp: z
    .string({ error: "OTP must be a 6-digit code." })
    .trim()
    .regex(/^\d{6}$/, { error: "OTP must be a 6-digit code." }),
  newPassword: z
    .string({
      error:
        "Password must be at least 8 characters and no more than 72 bytes.",
    })
    .refine((value) => Array.from(value).length >= 8, {
      error:
        "Password must be at least 8 characters and no more than 72 bytes.",
    })
    .refine((value) => Buffer.byteLength(value, "utf8") <= 72, {
      error:
        "Password must be at least 8 characters and no more than 72 bytes.",
    }),
});

export function validateLoginInput(input = {}) {
  return parseWithSchema(loginSchema, input);
}

export function validateForgotPasswordInput(input = {}) {
  return parseWithSchema(forgotPasswordSchema, input);
}

export function validateResetPasswordInput(input = {}) {
  return parseWithSchema(resetPasswordSchema, input);
}
