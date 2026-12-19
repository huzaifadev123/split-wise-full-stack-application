import assert from "node:assert/strict";
import test from "node:test";
import { v2 as cloudinary } from "cloudinary";
import User from "../src/models/User.js";
import {
  getMyProfile,
  updateMyProfile,
} from "../src/controllers/profile.controller.js";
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

function createUser(overrides = {}) {
  return {
    id: "profile-user-id",
    fullName: "Alex Rivera",
    username: "alex_rivera",
    email: "alex@example.com",
    profilePicture: "https://res.cloudinary.com/test/old.png",
    profilePicturePublicId: "split-wise/profile-pictures/old",
    createdAt: new Date("2026-01-01T00:00:00.000Z"),
    updatedAt: new Date("2026-01-01T00:00:00.000Z"),
    async save() {
      this.updatedAt = new Date();
    },
    ...overrides,
  };
}

test("get profile returns only public fields", async () => {
  const originalFindById = User.findById;
  const user = createUser();
  User.findById = async () => user;
  const response = createResponse();

  try {
    await getMyProfile({ auth: { userId: user.id } }, response, (error) => {
      throw error;
    });
  } finally {
    User.findById = originalFindById;
  }

  assert.equal(response.statusCode, 200);
  assert.equal(response.body.user.email, "alex@example.com");
  assert.equal("profilePicturePublicId" in response.body.user, false);
  assert.equal("passwordHash" in response.body.user, false);
});

test("profile update removes a picture from the user and Cloudinary", async () => {
  const originalFindById = User.findById;
  const originalDestroy = cloudinary.uploader.destroy;
  const environment = {
    CLOUDINARY_CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME,
    CLOUDINARY_API_KEY: process.env.CLOUDINARY_API_KEY,
    CLOUDINARY_API_SECRET: process.env.CLOUDINARY_API_SECRET,
  };
  const user = createUser();
  let deletedPublicId;
  process.env.CLOUDINARY_CLOUD_NAME = "test-cloud";
  process.env.CLOUDINARY_API_KEY = "test-api-key";
  process.env.CLOUDINARY_API_SECRET = "test-api-secret";
  User.findById = () => ({ select: async () => user });
  cloudinary.uploader.destroy = async (publicId) => {
    deletedPublicId = publicId;
    return { result: "ok" };
  };
  const response = createResponse();

  try {
    await updateMyProfile(
      {
        auth: { userId: user.id },
        body: { fullName: "  Alex R. ", removeProfilePicture: "true" },
      },
      response,
      (error) => {
        throw error;
      },
    );
  } finally {
    User.findById = originalFindById;
    cloudinary.uploader.destroy = originalDestroy;
    for (const [key, value] of Object.entries(environment)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }

  assert.equal(response.statusCode, 200);
  assert.equal(response.body.user.fullName, "Alex R.");
  assert.equal(response.body.user.profilePicture, null);
  assert.equal(user.profilePicturePublicId, null);
  assert.equal(deletedPublicId, "split-wise/profile-pictures/old");
});

test("profile update uploads a replacement image and returns its secure URL", async () => {
  const originalFindById = User.findById;
  const originalUploadStream = cloudinary.uploader.upload_stream;
  const originalDestroy = cloudinary.uploader.destroy;
  const environment = {
    CLOUDINARY_CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME,
    CLOUDINARY_API_KEY: process.env.CLOUDINARY_API_KEY,
    CLOUDINARY_API_SECRET: process.env.CLOUDINARY_API_SECRET,
  };
  const user = createUser();
  const imageBuffer = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a0u0AAAAASUVORK5CYII=",
    "base64",
  );
  const secureUrl =
    "https://res.cloudinary.com/test-cloud/image/upload/profile-pictures/new.png";
  let deletedPublicId;
  process.env.CLOUDINARY_CLOUD_NAME = "test-cloud";
  process.env.CLOUDINARY_API_KEY = "test-api-key";
  process.env.CLOUDINARY_API_SECRET = "test-api-secret";
  User.findById = () => ({ select: async () => user });
  cloudinary.uploader.upload_stream = (_options, callback) => ({
    end(buffer) {
      assert.deepEqual(buffer, imageBuffer);
      callback(null, {
        secure_url: secureUrl,
        public_id: "split-wise/profile-pictures/new",
      });
    },
  });
  cloudinary.uploader.destroy = async (publicId) => {
    deletedPublicId = publicId;
    return { result: "ok" };
  };
  const response = createResponse();

  try {
    await updateMyProfile(
      {
        auth: { userId: user.id },
        body: {},
        file: { buffer: imageBuffer },
      },
      response,
      (error) => {
        throw error;
      },
    );
  } finally {
    User.findById = originalFindById;
    cloudinary.uploader.upload_stream = originalUploadStream;
    cloudinary.uploader.destroy = originalDestroy;
    for (const [key, value] of Object.entries(environment)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }

  assert.equal(response.statusCode, 200);
  assert.equal(response.body.user.profilePicture, secureUrl);
  assert.equal(user.profilePicturePublicId, "split-wise/profile-pictures/new");
  assert.equal(deletedPublicId, "split-wise/profile-pictures/old");
});

test("profile endpoint requires authentication", async (context) => {
  const server = app.listen(0);
  await new Promise((resolve, reject) => {
    server.once("listening", resolve);
    server.once("error", reject);
  });
  context.after(() => new Promise((resolve) => server.close(resolve)));

  const response = await fetch(
    `http://127.0.0.1:${server.address().port}/api/users/me`,
  );
  const body = await response.json();

  assert.equal(response.status, 401);
  assert.equal(body.error, "Authentication required.");
});
