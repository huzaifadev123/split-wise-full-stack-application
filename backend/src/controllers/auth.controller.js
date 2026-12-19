import bcrypt from "bcryptjs";
import { fileTypeFromBuffer } from "file-type";
import User from "../models/User.js";
import { validateRegistrationInput } from "../utils/registration-validation.js";
import { createAuthToken } from "../utils/auth-token.js";
import {
  deleteProfilePicture,
  uploadProfilePicture,
} from "../services/cloudinary.js";

const supportedImageTypes = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
]);

async function removeCloudinaryImage(publicId) {
  if (!publicId) return;
  try {
    await deleteProfilePicture(publicId);
  } catch (error) {
    console.error("Could not remove a profile picture from Cloudinary:", error);
  }
}

export async function registerUser(request, response, next) {
  let cloudinaryPublicId;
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
      const detectedType = await fileTypeFromBuffer(request.file.buffer);
      if (!detectedType || !supportedImageTypes.has(detectedType.mime)) {
        return response.status(400).json({
          error: "Profile picture must be a JPEG, PNG, WebP, or AVIF image.",
        });
      }

      const uploadedImage = await uploadProfilePicture(request.file.buffer);
      cloudinaryPublicId = uploadedImage.publicId;
      profilePicture = uploadedImage.secureUrl;
    }

    const passwordHash = await bcrypt.hash(value.password, 12);
    const user = await User.create({
      fullName: value.fullName,
      username: value.username,
      email: value.email,
      passwordHash,
      profilePicture,
    });

    registrationCompleted = true;
    return response.status(201).json({
      message: "Registration successful.",
      token: createAuthToken(user),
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
      await removeCloudinaryImage(cloudinaryPublicId);
    }
  }
}
