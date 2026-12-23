import multer from "multer";

export function notFoundHandler(_request, response) {
  response.status(404).json({ error: "Not found." });
}

export function errorHandler(error, _request, response, _next) {
  if (response.headersSent) return;

  if (error.code === "CLOUDINARY_NOT_CONFIGURED") {
    return response.status(503).json({
      error: "Image storage is not configured.",
    });
  }

  if (Number.isInteger(error.http_code)) {
    console.error("Cloudinary request failed:", {
      status: error.http_code,
      message: error.message,
    });
    const message =
      error.http_code === 404
        ? "Cloudinary could not find this cloud. Check CLOUDINARY_CLOUD_NAME."
        : "Cloudinary could not store the image.";
    return response.status(502).json({ error: message });
  }

  if (error.type === "entity.too.large") {
    return response.status(413).json({ error: "Request body is too large." });
  }
  if (error.type === "entity.parse.failed") {
    return response.status(400).json({ error: "Malformed JSON request body." });
  }

  if (error instanceof multer.MulterError) {
    const status = error.code === "LIMIT_FILE_SIZE" ? 413 : 400;
    const field = error.field === "profilePicture" ? "Profile picture" : "Image";
    const size = error.field === "profilePicture" ? "1 MB" : "5 MB";
    const message =
      error.code === "LIMIT_FILE_SIZE"
        ? `${field} must be ${size} or smaller.`
        : "Invalid image upload.";
    return response.status(status).json({ error: message });
  }

  console.error("Request failed:", error);
  return response.status(500).json({ error: "An unexpected error occurred." });
}
