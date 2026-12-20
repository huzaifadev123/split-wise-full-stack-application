import { Router } from "express";
import { createTrip, getMyTrips } from "../controllers/trip.controller.js";
import { requireAuth } from "../middleware/require-auth.js";

const router = Router();

router.use(requireAuth);
router.get("/", getMyTrips);
router.post("/", createTrip);

export default router;
