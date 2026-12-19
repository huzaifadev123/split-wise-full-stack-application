import { isSupportedProfileImage } from "../utils/profile-image.js";
import { validateProfileUpdateInput } from "../utils/profile-validation.js";
import User from "../models/User.js";
import {
  deleteProfilePicture,
  uploadProfilePicture,
} from "../services/cloudinary.js";

function publicProfile(user) {
  return {
    id: user.id,
    fullName: user.fullName,
    username: user.username,
    email: user.email,
    profilePicture: user.profilePicture,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

async function removeCloudinaryImage(publicId) {
  if (!publicId) return;
  try {
    await deleteProfilePicture(publicId);
  } catch (error) {
    console.error("Could not remove a profile picture from Cloudinary:", error);
  }
}

export async function getMyProfile(request, response, next) {
  try {
    const user = await User.findById(request.auth.userId);
    if (!user) {
      return response.status(404).json({ error: "User profile not found." });
    }

    return response.status(200).json({ user: publicProfile(user) });
  } catch (error) {
    return next(error);
  }
}

export async function updateMyProfile(request, response, next) {
  const { value, errors, removeProfilePicture } = validateProfileUpdateInput(
    request.body,
    Boolean(request.file),
  );
  if (Object.keys(errors).length > 0) {
    return response.status(400).json({ error: "Validation failed.", details: errors });
  }

  let newlyUploadedPublicId;
  let saved = false;

  try {
    const user = await User.findById(request.auth.userId).select(
      "+profilePicturePublicId",
    );
    if (!user) {
      return response.status(404).json({ error: "User profile not found." });
    }

    const previousPublicId = user.profilePicturePublicId;
    if (request.file) {
      if (!(await isSupportedProfileImage(request.file.buffer))) {
        return response.status(400).json({
          error: "Profile picture must be a JPEG, PNG, WebP, or AVIF image.",
        });
      }

      const uploadedImage = await uploadProfilePicture(request.file.buffer);
      newlyUploadedPublicId = uploadedImage.publicId;
      user.profilePicture = uploadedImage.secureUrl;
      user.profilePicturePublicId = uploadedImage.publicId;
    } else if (removeProfilePicture) {
      user.profilePicture = null;
      user.profilePicturePublicId = null;
    }

    if (value.fullName !== undefined) user.fullName = value.fullName;
    if (value.username !== undefined) user.username = value.username;

    await user.save();
    saved = true;

    if (
      previousPublicId &&
      (removeProfilePicture || newlyUploadedPublicId) &&
      previousPublicId !== newlyUploadedPublicId
    ) {
      await removeCloudinaryImage(previousPublicId);
    }

    return response.status(200).json({
      message: "Profile updated successfully.",
      user: publicProfile(user),
    });
  } catch (error) {
    if (error.code === 11000) {
      return response.status(409).json({
        error: "Username is already in use.",
      });
    }
    return next(error);
  } finally {
    if (!saved) {
      await removeCloudinaryImage(newlyUploadedPublicId);
    }
  }
}
