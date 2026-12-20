import { Router } from "express";
import {
  createTrip,
  deleteTrip,
  getMyTrips,
  updateTrip,
} from "../controllers/trip.controller.js";
import { requireAuth } from "../middleware/require-auth.js";

const router = Router();

router.use(requireAuth);
router.get("/", getMyTrips);
router.post("/", createTrip);
router.patch("/:tripId", updateTrip);
router.delete("/:tripId", deleteTrip);

export default router;
