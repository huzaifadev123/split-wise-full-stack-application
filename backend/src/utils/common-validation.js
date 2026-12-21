import { z } from "zod";

export const usernameSchema = z
  .string({
    error:
      "Username must be 3-30 characters and contain only letters, numbers, or underscores.",
  })
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9_]{3,30}$/, {
    error:
      "Username must be 3-30 characters and contain only letters, numbers, or underscores.",
  });

export const emailSchema = z
  .string({ error: "Enter a valid email address." })
  .trim()
  .toLowerCase()
  .max(254, { error: "Enter a valid email address." })
  .pipe(z.email({ error: "Enter a valid email address." }));
