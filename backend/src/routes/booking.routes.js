
import express from "express";

import {
  confirmBooking,
  cancelBooking,
  getMyBookings,
} from "../controllers/booking.controller.js";

import { protect } from "../middleware/auth.middleware.js";

const router = express.Router();

// View my bookings
router.get("/my", protect, getMyBookings);

// Confirm a seat hold
router.post("/:holdId/confirm", protect, confirmBooking);

// Cancel a booking
router.patch("/:bookingId/cancel", protect, cancelBooking);

export default router;
