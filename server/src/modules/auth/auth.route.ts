import { Router } from "express";
import express from "express";
import { rateLimit } from "express-rate-limit";
import { requireClientOrigin } from "../../middleware/client-origin.middleware.ts";
import {
  getCurrentSession,
  deleteCurrentProfileImage,
  demoLogin,
  handleGoogleCallback,
  login,
  logout,
  register,
  startGoogleAuth,
  updateCurrentProfile,
  uploadCurrentProfileImage,
} from "./auth.controller.ts";
import { requireAuth } from "../../middleware/auth.middleware.ts";

export const authRouter = Router();

const credentialRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many authentication attempts. Try again later." },
});

const googleStartRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
});

const profileImageRateLimit = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many profile image uploads. Try again later." },
});

authRouter.get("/google/callback", handleGoogleCallback);
authRouter.get("/me", getCurrentSession);
authRouter.patch("/profile", requireClientOrigin, requireAuth, updateCurrentProfile);
authRouter.post(
  "/profile/avatar",
  requireClientOrigin,
  requireAuth,
  profileImageRateLimit,
  express.raw({ type: ["image/jpeg", "image/png", "image/webp"], limit: "5mb" }),
  uploadCurrentProfileImage,
);
authRouter.delete("/profile/avatar", requireClientOrigin, requireAuth, deleteCurrentProfileImage);
authRouter.post("/register", requireClientOrigin, credentialRateLimit, register);
authRouter.post("/login", requireClientOrigin, credentialRateLimit, login);
authRouter.post("/demo-login", requireClientOrigin, credentialRateLimit, demoLogin);
authRouter.post("/google", requireClientOrigin, googleStartRateLimit, startGoogleAuth);
authRouter.post("/logout", requireClientOrigin, logout);
