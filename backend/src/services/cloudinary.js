import { v2 as cloudinary } from "cloudinary";

function cloudinaryConfigurationError() {
  const error = new Error("Cloudinary environment variables are not configured.");
  error.code = "CLOUDINARY_NOT_CONFIGURED";
  return error;
}

function configureCloudinary() {
  let cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  let apiKey = process.env.CLOUDINARY_API_KEY;
  let apiSecret = process.env.CLOUDINARY_API_SECRET;
  const cloudinaryUrl =
    process.env.CLOUDINARY_URL ||
    (cloudName?.startsWith("cloudinary://") ? cloudName : undefined);

  if (cloudinaryUrl) {
    try {
      const parsedUrl = new URL(cloudinaryUrl);
      if (parsedUrl.protocol !== "cloudinary:" || !parsedUrl.hostname) {
        throw cloudinaryConfigurationError();
      }

      cloudName = parsedUrl.hostname;
      apiKey = decodeURIComponent(parsedUrl.username) || apiKey;
      apiSecret = decodeURIComponent(parsedUrl.password) || apiSecret;
    } catch {
      throw cloudinaryConfigurationError();
    }
  }

  if (
    !cloudName ||
    !/^[A-Za-z0-9_-]+$/.test(cloudName) ||
    !apiKey ||
    !apiSecret
  ) {
    throw cloudinaryConfigurationError();
  }

  cloudinary.config({
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
    secure: true,
  });
}

export function uploadProfilePicture(buffer) {
  configureCloudinary();

  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: "split-wise/profile-pictures",
        resource_type: "image",
      },
      (error, result) => {
        if (error) {
          reject(error);
          return;
        }
        if (!result?.secure_url || !result.public_id) {
          reject(new Error("Cloudinary did not return an image URL."));
          return;
        }

        resolve({
          secureUrl: result.secure_url,
          publicId: result.public_id,
        });
      },
    );

    uploadStream.end(buffer);
  });
}

export async function deleteProfilePicture(publicId) {
  configureCloudinary();
  await cloudinary.uploader.destroy(publicId, { resource_type: "image" });
}
