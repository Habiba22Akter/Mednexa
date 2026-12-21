import { Router, type RequestHandler } from "express";
import { rateLimit } from "express-rate-limit";
import { isAllowedClientOrigin } from "../../config/client-origins.ts";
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
  const origin = req.get("origin");
  if (!origin || !isAllowedClientOrigin(origin)) {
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
