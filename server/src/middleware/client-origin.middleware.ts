import type { RequestHandler } from "express";
import { isAllowedClientOrigin } from "../config/client-origins.ts";

export const requireClientOrigin: RequestHandler = (req, res, next) => {
  const origin = req.get("origin");
  if (!origin || !isAllowedClientOrigin(origin)) {
    res.status(403).json({ success: false, message: "Request origin is not allowed." });
    return;
  }
  next();
};
