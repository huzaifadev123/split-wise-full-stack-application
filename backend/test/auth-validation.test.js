import assert from "node:assert/strict";
import test from "node:test";
import {
  validateForgotPasswordInput,
  validateLoginInput,
  validateResetPasswordInput,
} from "../src/utils/auth-validation.js";

test("normalizes login identifiers for email and username login", () => {
  assert.deepEqual(
    validateLoginInput({ identifier: " Alex@Example.com ", password: "pass word" }),
    {
      value: { identifier: "alex@example.com", password: "pass word" },
      errors: {},
    },
  );
  assert.deepEqual(
    validateLoginInput({ identifier: " Alex_01 ", password: "pass word" }),
    {
      value: { identifier: "alex_01", password: "pass word" },
      errors: {},
    },
  );
});

test("validates forgot and reset password request fields", () => {
  assert.ok(validateForgotPasswordInput({ email: "bad-email" }).errors.email);
  assert.deepEqual(
    Object.keys(
      validateResetPasswordInput({
        email: "person@example.com",
        otp: "12345",
        newPassword: "short",
      }).errors,
    ).sort(),
    ["newPassword", "otp"],
  );
});
