import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { registerUser } from "../controllers/auth.controller.js";
import {
  forgotPassword,
  login,
  logout,
  resetPassword,
} from "../controllers/session.controller.js";
import { requireAuth } from "../middleware/require-auth.js";
import { profilePictureUpload } from "../middleware/upload.js";

const router = Router();

const createAuthRateLimit = (limit) =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit,
    standardHeaders: "draft-8",
    legacyHeaders: false,
  });

router.post(
  "/register",
  createAuthRateLimit(10),
  profilePictureUpload,
  registerUser,
);

router.post("/login", createAuthRateLimit(10), login);
router.post("/logout", requireAuth, logout);
router.post("/forgot-password", createAuthRateLimit(5), forgotPassword);
router.post("/reset-password", createAuthRateLimit(5), resetPassword);

export default router;
