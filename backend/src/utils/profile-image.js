import { fileTypeFromBuffer } from "file-type";

const supportedImageTypes = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
]);

export async function isSupportedProfileImage(buffer) {
  const detectedType = await fileTypeFromBuffer(buffer);
  return Boolean(detectedType && supportedImageTypes.has(detectedType.mime));
}
