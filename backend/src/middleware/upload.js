import multer from "multer";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fields: 4,
    fieldSize: 2 * 1024,
    fileSize: 1 * 1024 * 1024,
    files: 1,
    parts: 5,
  },
});

export const profilePictureUpload = upload.single("profilePicture");
