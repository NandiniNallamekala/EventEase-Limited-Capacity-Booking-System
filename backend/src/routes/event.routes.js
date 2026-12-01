
import express from "express";

import {
  createEvent,
  getAllEvents,
} from "../controllers/event.controller.js";

import {
  protect,
  requireRole,
} from "../middleware/auth.middleware.js";

const router = express.Router();

// Anyone can view all events
router.get("/", getAllEvents);

// Only organisers can create events
router.post(
  "/",
  protect,
  requireRole("ORGANISER"),
  createEvent
);

export default router;
