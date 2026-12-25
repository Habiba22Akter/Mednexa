import type { RequestHandler } from "express";
import {
  AuthConfigurationError,
  getSessionAccount,
  readSessionCookie,
} from "../modules/auth/auth.service.ts";
import type { AccountRole } from "../modules/auth/auth.model.ts";

export const requireAuth: RequestHandler = async (req, res, next) => {
  const token = readSessionCookie(req);
  if (!token) {
    res.status(401).json({ success: false, message: "Authentication is required." });
    return;
  }

  let account;
  try {
    account = await getSessionAccount(token);
  } catch (error) {
    if (error instanceof AuthConfigurationError) {
      res.status(503).json({ success: false, message: error.message });
      return;
    }
    next(error);
    return;
  }

  if (!account) {
    res.status(401).json({ success: false, message: "Authentication is required." });
    return;
  }

  req.authUser = account;
  next();
};

export function requireRoles(...allowedRoles: AccountRole[]): RequestHandler {
  return (req, res, next) => {
    if (!req.authUser) {
      res.status(401).json({ success: false, message: "Authentication is required." });
      return;
    }

    if (!allowedRoles.includes(req.authUser.role)) {
      res.status(403).json({ success: false, message: "You do not have permission to access this resource." });
      return;
    }

    next();
  };
}
import type {} from "../types/express.ts";
