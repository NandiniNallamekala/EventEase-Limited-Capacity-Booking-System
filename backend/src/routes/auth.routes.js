
import express from "express";

import {
  signup,
  login,
  changePassword,
} from "../controllers/auth.controller.js";

import { protect } from "../middleware/auth.middleware.js";

const router = express.Router();

// Public authentication routes
router.post("/signup", signup);
router.post("/login", login);

// Protected routes
router.get("/me", protect, (req, res) => {
  res.status(200).json({
    success: true,
    message: "You are authenticated!",
    user: req.user,
  });
});

// Change password (current password is NOT required)
router.patch("/change-password", protect, changePassword);

export default router;

