import express from "express";
import {
  register,
  login,
  googleAuth,
  completeProfile,
  getMe,
  resetPassword,
  logout,
} from "../controllers/authController.js";
import protect from "../middleware/authMiddleware.js";

const router = express.Router();

// Public routes
router.post("/register", register);
router.post("/login", login);
router.post("/google", googleAuth);
router.post("/logout", logout);

// Protected routes (must be logged in)
router.get("/me", protect, getMe);
router.post("/complete-profile", protect, completeProfile);
router.put("/reset-password", protect, resetPassword);

export default router;
