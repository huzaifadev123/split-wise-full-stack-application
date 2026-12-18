import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { registerUser } from "../controllers/auth.controller.js";
import { profilePictureUpload } from "../middleware/upload.js";

const router = Router();

router.post(
  "/register",
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: "draft-8",
    legacyHeaders: false,
  }),
  profilePictureUpload,
  registerUser,
);

export default router;
