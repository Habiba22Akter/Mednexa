import { Router } from "express";
import {
  getCurrentSession,
  handleGoogleCallback,
  logout,
  startGoogleAuth,
} from "./auth.controller.ts";

export const authRouter = Router();

authRouter.get("/google", startGoogleAuth);
authRouter.get("/google/callback", handleGoogleCallback);
authRouter.get("/me", getCurrentSession);
authRouter.post("/logout", logout);
