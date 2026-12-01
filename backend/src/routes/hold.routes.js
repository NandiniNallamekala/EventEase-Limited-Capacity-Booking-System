
import express from "express";

import {
  createSeatHold,
  getMyHolds,
  cancelSeatHold,
} from "../controllers/hold.controller.js";

import { protect } from "../middleware/auth.middleware.js";

const router = express.Router();

// Get all holds belonging to logged-in user
router.get("/my", protect, getMyHolds);

// Create a new seat hold
router.post("/:eventId", protect, createSeatHold);

// Cancel an existing seat hold
router.delete("/:holdId/cancel", protect, cancelSeatHold);

export default router;
