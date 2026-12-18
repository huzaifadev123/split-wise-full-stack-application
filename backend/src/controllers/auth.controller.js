import { randomUUID } from "node:crypto";
import { rename, unlink } from "node:fs/promises";
import path from "node:path";
import bcrypt from "bcryptjs";
import { fileTypeFromFile } from "file-type";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { validateRegistrationInput } from "../utils/registration-validation.js";
import { UPLOAD_DIR } from "../utils/upload-storage.js";

const imageExtensions = new Map([
  ["image/jpeg", ".jpg"],
  ["image/png", ".png"],
  ["image/webp", ".webp"],
]);

async function removeFile(filePath) {
  if (!filePath) return;

  try {
    await unlink(filePath);
  } catch (error) {
    if (error.code !== "ENOENT") {
      console.error("Could not remove an uploaded profile picture:", error);
    }
  }
}

export async function registerUser(request, response, next) {
  let stagedFilePath = request.file?.path;
  let finalFilePath;
  let registrationCompleted = false;

  try {
    const { value, errors } = validateRegistrationInput(request.body);
    if (Object.keys(errors).length > 0) {
      return response.status(400).json({
        error: "Validation failed.",
        details: errors,
      });
    }

    let profilePicture;
    if (request.file) {
      const detectedType = await fileTypeFromFile(request.file.path);
      const extension = detectedType && imageExtensions.get(detectedType.mime);
      if (!extension) {
        return response.status(400).json({
          error: "Profile picture must be a JPEG, PNG, or WebP image.",
        });
      }

      const filename = `${randomUUID()}${extension}`;
      finalFilePath = path.join(UPLOAD_DIR, filename);
      await rename(request.file.path, finalFilePath);
      stagedFilePath = undefined;
      profilePicture = `/uploads/${filename}`;
    }

    const passwordHash = await bcrypt.hash(value.password, 12);
    const user = await User.create({
      fullName: value.fullName,
      username: value.username,
      email: value.email,
      passwordHash,
      profilePicture,
    });

    const token = jwt.sign(
      { sub: user.id },
      process.env.JWT_SECRET,
      { expiresIn: "7d" },
    );

    registrationCompleted = true;
    return response.status(201).json({
      message: "Registration successful.",
      token,
      user: {
        id: user.id,
        fullName: user.fullName,
        username: user.username,
        email: user.email,
        profilePicture: user.profilePicture,
        createdAt: user.createdAt,
      },
    });
  } catch (error) {
    if (error.code === 11000) {
      return response.status(409).json({
        error: "Username or email is already in use.",
      });
    }
    return next(error);
  } finally {
    if (!registrationCompleted) {
      await removeFile(stagedFilePath);
      await removeFile(finalFilePath);
    }
  }
}
