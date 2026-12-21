import { Router } from "express";
import {
  createTrip,
  deleteTrip,
  getMyTrips,
  updateTrip,
} from "../controllers/trip.controller.js";
import {
  getMyInvitations,
  getTripNotifications,
  getTripMembers,
  inviteTripMember,
  removeTripMember,
  respondToInvitation,
  updateTripMemberRole,
} from "../controllers/trip-members.controller.js";
import { requireAuth } from "../middleware/require-auth.js";

const router = Router();

router.use(requireAuth);
router.get("/invitations", getMyInvitations);
router.get("/notifications", getTripNotifications);
router.post("/invitations/:invitationId/respond", respondToInvitation);
router.get("/", getMyTrips);
router.post("/", createTrip);
router.get("/:tripId/members", getTripMembers);
router.post("/:tripId/invitations", inviteTripMember);
router.patch("/:tripId/members/:userId", updateTripMemberRole);
router.delete("/:tripId/members/:userId", removeTripMember);
router.patch("/:tripId", updateTrip);
router.delete("/:tripId", deleteTrip);

export default router;
