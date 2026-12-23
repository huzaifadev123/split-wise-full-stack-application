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

const contributionUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fields: 5,
    fieldSize: 2 * 1024,
    fileSize: 5 * 1024 * 1024,
    files: 1,
    parts: 6,
  },
}).single("image");

export const profilePictureUpload = upload.single("profilePicture");
export const contributionImageUpload = contributionUpload;
