import { Router, type RequestHandler } from "express";
import { rateLimit } from "express-rate-limit";
import {
  getCurrentSession,
  handleGoogleCallback,
  login,
  logout,
  register,
  startGoogleAuth,
} from "./auth.controller.ts";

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

const requireClientOrigin: RequestHandler = (req, res, next) => {
  const allowedOrigin = new URL(process.env.CLIENT_URL || "http://localhost:3000").origin;
  if (req.get("origin") !== allowedOrigin) {
    res.status(403).json({ success: false, message: "Request origin is not allowed." });
    return;
  }
  next();
};

authRouter.get("/google/callback", handleGoogleCallback);
authRouter.get("/me", getCurrentSession);
authRouter.post("/register", requireClientOrigin, credentialRateLimit, register);
authRouter.post("/login", requireClientOrigin, credentialRateLimit, login);
authRouter.post("/google", requireClientOrigin, googleStartRateLimit, startGoogleAuth);
authRouter.post("/logout", requireClientOrigin, logout);
