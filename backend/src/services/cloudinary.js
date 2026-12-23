import { v2 as cloudinary } from "cloudinary";
import { z } from "zod";

const cloudinaryUrlSchema = z.string().refine(
  (value) => {
    try {
      const parsedUrl = new URL(value);
      return parsedUrl.protocol === "cloudinary:" && Boolean(parsedUrl.hostname);
    } catch {
      return false;
    }
  },
  { error: "Invalid Cloudinary URL." },
);
const cloudinaryCredentialsSchema = z.object({
  cloudName: z
    .string()
    .regex(/^[A-Za-z0-9_-]+$/, { error: "Invalid Cloudinary cloud name." }),
  apiKey: z.string().min(1, { error: "Cloudinary API key is required." }),
  apiSecret: z.string().min(1, { error: "Cloudinary API secret is required." }),
});
const cloudinaryUploadResultSchema = z.object({
  secure_url: z.url({ protocol: /^https$/ }),
  public_id: z.string().min(1),
});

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
    const urlResult = cloudinaryUrlSchema.safeParse(cloudinaryUrl);
    if (!urlResult.success) {
      throw cloudinaryConfigurationError();
    }

    try {
      const parsedUrl = new URL(urlResult.data);
      cloudName = parsedUrl.hostname;
      apiKey = decodeURIComponent(parsedUrl.username) || apiKey;
      apiSecret = decodeURIComponent(parsedUrl.password) || apiSecret;
    } catch {
      throw cloudinaryConfigurationError();
    }
  }

  const credentials = cloudinaryCredentialsSchema.safeParse({
    cloudName,
    apiKey,
    apiSecret,
  });
  if (!credentials.success) {
    throw cloudinaryConfigurationError();
  }

  cloudinary.config({
    cloud_name: credentials.data.cloudName,
    api_key: credentials.data.apiKey,
    api_secret: credentials.data.apiSecret,
    secure: true,
  });
}

export function uploadImage(buffer, folder) {
  configureCloudinary();

  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: "image",
      },
      (error, result) => {
        if (error) {
          reject(error);
          return;
        }
        const parsedResult = cloudinaryUploadResultSchema.safeParse(result);
        if (!parsedResult.success) {
          reject(new Error("Cloudinary did not return an image URL."));
          return;
        }

        resolve({
          secureUrl: parsedResult.data.secure_url,
          publicId: parsedResult.data.public_id,
        });
      },
    );

    uploadStream.end(buffer);
  });
}

export function uploadProfilePicture(buffer) {
  return uploadImage(buffer, "split-wise/profile-pictures");
}

export function uploadContributionImage(buffer) {
  return uploadImage(buffer, "split-wise/contributions");
}

export async function deleteProfilePicture(publicId) {
  configureCloudinary();
  await cloudinary.uploader.destroy(publicId, { resource_type: "image" });
}
