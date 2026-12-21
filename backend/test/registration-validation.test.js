import assert from "node:assert/strict";
import test from "node:test";
import { validateRegistrationInput } from "../src/utils/registration-validation.js";
import app from "../src/app.js";

async function getTestServerUrl(context) {
  const server = app.listen(0);
  await new Promise((resolve, reject) => {
    server.once("listening", resolve);
    server.once("error", reject);
  });
  context.after(() => new Promise((resolve) => server.close(resolve)));
  return `http://127.0.0.1:${server.address().port}`;
}

test("normalizes name, username, and email while preserving the password", () => {
  const result = validateRegistrationInput({
    fullName: "  Alex Rivera ",
    username: "Alex_01",
    email: " ALEX@Example.com ",
    password: "pass word1",
  });

  assert.deepEqual(result.errors, {});
  assert.deepEqual(result.value, {
    fullName: "Alex Rivera",
    username: "alex_01",
    email: "alex@example.com",
    password: "pass word1",
  });
});

test("rejects malformed registration fields and bcrypt-overlong passwords", () => {
  const result = validateRegistrationInput({
    fullName: " ",
    username: "no spaces",
    email: "not-an-email",
    password: "é".repeat(37),
  });

  assert.deepEqual(Object.keys(result.errors).sort(), [
    "email",
    "fullName",
    "password",
    "username",
  ]);
});

test("requires a password instead of accepting a password hash field", () => {
  const result = validateRegistrationInput({
    fullName: "Alex Rivera",
    username: "alex_rivera",
    email: "alex@example.com",
    passwordHash: "client-hashed-password",
  });

  assert.ok(result.errors.password);
  assert.deepEqual(result.value, {});
});

test("reports a Zod object validation error for malformed registration bodies", () => {
  const result = validateRegistrationInput([]);

  assert.deepEqual(result.value, {});
  assert.ok(result.errors.body);
});

test("registration endpoint rejects invalid input before database access", async (context) => {
  const response = await fetch(
    `${await getTestServerUrl(context)}/api/auth/register`,
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        fullName: "",
        username: "x",
        email: "not-an-email",
        password: "short",
      }),
    },
  );
  const body = await response.json();

  assert.equal(response.status, 400);
  assert.equal(body.error, "Validation failed.");
  assert.ok(body.details.fullName);
  assert.ok(body.details.username);
  assert.ok(body.details.email);
  assert.ok(body.details.password);
});

test("registration endpoint rejects files whose contents are not an image", async (context) => {
  const form = new FormData();
  form.set("fullName", "Alex Rivera");
  form.set("username", "alex_rivera");
  form.set("email", "alex@example.com");
  form.set("password", "secure-pass1");
  form.set(
    "profilePicture",
    new Blob(["not an image"], { type: "image/png" }),
    "profile.png",
  );

  const response = await fetch(
    `${await getTestServerUrl(context)}/api/auth/register`,
    { method: "POST", body: form },
  );
  const body = await response.json();

  assert.equal(response.status, 400);
  assert.match(body.error, /JPEG, PNG, WebP, or AVIF/);
});
