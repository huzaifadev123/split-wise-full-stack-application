import assert from "node:assert/strict";
import test from "node:test";
import { validateProfileUpdateInput } from "../src/utils/profile-validation.js";

test("normalizes supplied profile fields and allows removing the picture", () => {
  const result = validateProfileUpdateInput(
    {
      fullName: "  Alex Rivera ",
      username: "Alex_01",
      removeProfilePicture: "true",
    },
    false,
  );

  assert.deepEqual(result.errors, {});
  assert.deepEqual(result.value, {
    fullName: "Alex Rivera",
    username: "alex_01",
  });
  assert.equal(result.removeProfilePicture, true);
});

test("rejects email edits, invalid fields, and conflicting picture actions", () => {
  const emailResult = validateProfileUpdateInput(
    { email: "new@example.com" },
    false,
  );
  assert.ok(emailResult.errors.email);

  const conflictResult = validateProfileUpdateInput(
    { removeProfilePicture: true },
    true,
  );
  assert.ok(conflictResult.errors.removeProfilePicture);
});
