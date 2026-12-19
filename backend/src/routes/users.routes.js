import { Router } from "express";
import {
  getMyProfile,
  updateMyProfile,
} from "../controllers/profile.controller.js";
import { requireAuth } from "../middleware/require-auth.js";
import { profilePictureUpload } from "../middleware/upload.js";

const router = Router();

router.use(requireAuth);
router.get("/me", getMyProfile);
router.patch("/me", profilePictureUpload, updateMyProfile);

export default router;
