import { fileTypeFromBuffer } from "file-type";
import { z } from "zod";

const supportedImageTypeSchema = z.enum([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
]);

export async function isSupportedProfileImage(buffer) {
  const detectedType = await fileTypeFromBuffer(buffer);
  return Boolean(detectedType && supportedImageTypeSchema.safeParse(detectedType.mime).success);
}
