import assert from "node:assert/strict";
import test from "node:test";
import { v2 as cloudinary } from "cloudinary";
import { registerUser } from "../src/controllers/auth.controller.js";
import User from "../src/models/User.js";

test("stores and returns Cloudinary's secure profile picture URL", async () => {
  const imageBuffer = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a0u0AAAAASUVORK5CYII=",
    "base64",
  );
  const secureUrl =
    "https://res.cloudinary.com/test-cloud/image/upload/profile-pictures/avatar.png";
  const originalCreate = User.create;
  const originalUploadStream = cloudinary.uploader.upload_stream;
  const env = {
    CLOUDINARY_CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME,
    CLOUDINARY_API_KEY: process.env.CLOUDINARY_API_KEY,
    CLOUDINARY_API_SECRET: process.env.CLOUDINARY_API_SECRET,
    JWT_SECRET: process.env.JWT_SECRET,
  };
  let createdUser;
  let responseBody;
  let responseStatus;

  process.env.CLOUDINARY_CLOUD_NAME =
    "cloudinary://test-api-key:test-api-secret@test-cloud";
  process.env.CLOUDINARY_API_KEY = "test-api-key";
  process.env.CLOUDINARY_API_SECRET = "test-api-secret";
  process.env.JWT_SECRET = "test-jwt-secret-at-least-32-characters";
  User.create = async (document) => {
    createdUser = document;
    return {
      id: "test-user-id",
      ...document,
      createdAt: new Date("2026-01-01T00:00:00.000Z"),
    };
  };
  cloudinary.uploader.upload_stream = (_options, callback) => ({
    end(buffer) {
      assert.deepEqual(buffer, imageBuffer);
      callback(null, { secure_url: secureUrl, public_id: "profile-pictures/avatar" });
    },
  });

  try {
    await registerUser(
      {
        body: {
          fullName: "Alex Rivera",
          username: "alex_rivera",
          email: "alex@example.com",
          password: "secure-pass1",
        },
        file: { buffer: imageBuffer },
      },
      {
        status(status) {
          responseStatus = status;
          return this;
        },
        json(body) {
          responseBody = body;
          return this;
        },
      },
      (error) => {
        throw error;
      },
    );
  } finally {
    User.create = originalCreate;
    cloudinary.uploader.upload_stream = originalUploadStream;
    for (const [key, value] of Object.entries(env)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }

  assert.equal(responseStatus, 201);
  assert.equal(createdUser.profilePicture, secureUrl);
  assert.equal(responseBody.user.profilePicture, secureUrl);
  assert.match(responseBody.user.profilePicture, /^https:\/\/res\.cloudinary\.com\//);
});
