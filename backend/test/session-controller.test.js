import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";
import bcrypt from "bcryptjs";
import User from "../src/models/User.js";
import {
  forgotPassword,
  login,
  logout,
  resetPassword,
} from "../src/controllers/session.controller.js";
import app from "../src/app.js";

function createResponse() {
  return {
    statusCode: undefined,
    body: undefined,
    status(statusCode) {
      this.statusCode = statusCode;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
}

test("login returns a JWT and safe user data for a valid password", async () => {
  const originalFindOne = User.findOne;
  const originalJwtSecret = process.env.JWT_SECRET;
  const passwordHash = await bcrypt.hash("password123", 4);
  const user = {
    id: "user-123",
    fullName: "Alex Rivera",
    username: "alex_rivera",
    email: "alex@example.com",
    profilePicture: null,
    createdAt: new Date("2026-01-01T00:00:00.000Z"),
    passwordHash,
    tokenVersion: 0,
  };
  process.env.JWT_SECRET = "test-jwt-secret-at-least-32-characters";
  User.findOne = () => ({ select: async () => user });
  const response = createResponse();

  try {
    await login(
      { body: { identifier: "ALEX@example.com", password: "password123" } },
      response,
      (error) => {
        throw error;
      },
    );
  } finally {
    User.findOne = originalFindOne;
    if (originalJwtSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = originalJwtSecret;
  }

  assert.equal(response.statusCode, 200);
  assert.ok(response.body.token);
  assert.equal(response.body.user.email, "alex@example.com");
  assert.equal("passwordHash" in response.body.user, false);
});

test("logout invalidates the current token version", async () => {
  const originalUpdateOne = User.updateOne;
  let update;
  User.updateOne = async (...args) => {
    update = args;
    return { matchedCount: 1 };
  };
  const response = createResponse();

  try {
    await logout(
      { auth: { userId: "user-123", tokenVersion: 0 } },
      response,
      (error) => {
        throw error;
      },
    );
  } finally {
    User.updateOne = originalUpdateOne;
  }

  assert.equal(response.statusCode, 200);
  assert.equal(update[0]._id, "user-123");
  assert.equal(update[1].$inc.tokenVersion, 1);
});

test("logout endpoint requires a bearer token", async (context) => {
  const server = app.listen(0);
  await new Promise((resolve, reject) => {
    server.once("listening", resolve);
    server.once("error", reject);
  });
  context.after(() => new Promise((resolve) => server.close(resolve)));

  const response = await fetch(
    `http://127.0.0.1:${server.address().port}/api/auth/logout`,
    { method: "POST" },
  );
  const body = await response.json();

  assert.equal(response.status, 401);
  assert.equal(body.error, "Authentication required.");
});

test("forgot password stores an expiring hashed demo OTP without returning it", async () => {
  const originalUpdateOne = User.updateOne;
  const originalNodeEnv = process.env.NODE_ENV;
  let update;
  process.env.NODE_ENV = "test";
  User.updateOne = async (...args) => {
    update = args;
    return { matchedCount: 1 };
  };
  const response = createResponse();

  try {
    await forgotPassword(
      { body: { email: " Alex@Example.com " } },
      response,
      (error) => {
        throw error;
      },
    );
  } finally {
    User.updateOne = originalUpdateOne;
    if (originalNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = originalNodeEnv;
  }

  assert.equal(response.statusCode, 200);
  assert.equal(update[0].email, "alex@example.com");
  assert.equal(
    update[1].$set.passwordResetCodeHash,
    createHash("sha256").update("000000").digest("hex"),
  );
  assert.ok(update[1].$set.passwordResetExpiresAt instanceof Date);
  assert.equal(JSON.stringify(response.body).includes("000000"), false);
});

test("reset password changes the hash and invalidates existing sessions", async () => {
  const originalFindOne = User.findOne;
  const originalUpdateOne = User.updateOne;
  const originalNodeEnv = process.env.NODE_ENV;
  let update;
  const user = {
    id: "user-123",
    passwordResetCodeHash: createHash("sha256").update("000000").digest("hex"),
  };
  process.env.NODE_ENV = "test";
  User.findOne = () => ({
    select: async () => user,
  });
  User.updateOne = async (...args) => {
    update = args;
    return { matchedCount: 1 };
  };
  const response = createResponse();

  try {
    await resetPassword(
      {
        body: {
          email: "alex@example.com",
          otp: "000000",
          newPassword: "new-password123",
        },
      },
      response,
      (error) => {
        throw error;
      },
    );
  } finally {
    User.findOne = originalFindOne;
    User.updateOne = originalUpdateOne;
    if (originalNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = originalNodeEnv;
  }

  assert.equal(response.statusCode, 200);
  assert.equal(update[1].$inc.tokenVersion, 1);
  assert.equal(update[1].$unset.passwordResetCodeHash, 1);
  assert.ok(update[1].$set.passwordHash);
  assert.notEqual(update[1].$set.passwordHash, "new-password123");
});

test("fixed OTP password reset is disabled in production", async () => {
  const originalNodeEnv = process.env.NODE_ENV;
  process.env.NODE_ENV = "production";
  const response = createResponse();

  try {
    await resetPassword(
      { body: { email: "alex@example.com", otp: "000000", newPassword: "new-password123" } },
      response,
      (error) => {
        throw error;
      },
    );
  } finally {
    if (originalNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = originalNodeEnv;
  }

  assert.equal(response.statusCode, 503);
});
