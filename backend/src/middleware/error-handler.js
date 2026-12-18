import multer from "multer";

export function notFoundHandler(_request, response) {
  response.status(404).json({ error: "Not found." });
}

export function errorHandler(error, _request, response, _next) {
  if (response.headersSent) return;

  if (error.code === "CLOUDINARY_NOT_CONFIGURED") {
    return response.status(503).json({
      error: "Profile-picture storage is not configured.",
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
        : "Cloudinary could not store the profile picture.";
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
    const message =
      error.code === "LIMIT_FILE_SIZE"
        ? "Profile picture must be 5 MB or smaller."
        : "Invalid profile picture upload.";
    return response.status(status).json({ error: message });
  }

  console.error("Request failed:", error);
  return response.status(500).json({ error: "An unexpected error occurred." });
}
