import multer from "multer";
import { UPLOAD_STAGING_DIR } from "../utils/upload-storage.js";

const upload = multer({
  dest: UPLOAD_STAGING_DIR,
  limits: {
    fields: 4,
    fieldSize: 2 * 1024,
    fileSize: 5 * 1024 * 1024,
    files: 1,
    parts: 5,
  },
});

export const profilePictureUpload = upload.single("profilePicture");
