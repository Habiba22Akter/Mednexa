import type { Request, Response } from "express";
import type { PublicAuthAccount } from "../auth/auth.service.ts";
import { AuthRequestError } from "../auth/auth.service.ts";
import {
  changeAdminManagedUserRole,
  getAdminOverview,
  getAdminPaymentAudit,
  getAdminUsers,
  getDoctorApplications,
  getOperatorApplications,
  reviewDoctorListing,
  reviewOperatorApplication,
} from "./admin.service.ts";

function getAdmin(req: Request, res: Response): PublicAuthAccount | null {
  if (req.authUser?.role === "admin") return req.authUser;
  res.status(req.authUser ? 403 : 401).json({
    success: false,
    message: req.authUser ? "Admin access is required." : "Authentication is required.",
  });
  return null;
}

async function respond(
  req: Request,
  res: Response,
  action: () => Promise<unknown>,
) {
  if (!getAdmin(req, res)) return;
  try {
    const data = await action();
    res.status(200).json({ success: true, data });
  } catch (error) {
    if (error instanceof AuthRequestError) {
      res.status(error.statusCode).json({ success: false, message: error.message });
      return;
    }
    throw error;
  }
}

export async function getOverview(req: Request, res: Response) {
  return respond(req, res, getAdminOverview);
}

export async function getDoctors(req: Request, res: Response) {
  return respond(req, res, () => getDoctorApplications(req.query));
}

export async function updateDoctor(req: Request, res: Response) {
  const admin = getAdmin(req, res);
  if (!admin) return;
  if (admin.isDemoAccount) {
    res.status(403).json({ success: false, message: "Demo admin accounts have read-only access." });
    return;
  }
  const doctorId = req.params.doctorId;
  if (typeof doctorId !== "string") {
    res.status(400).json({ success: false, message: "A valid doctor ID is required." });
    return;
  }
  return respond(req, res, () => reviewDoctorListing(doctorId, req.body));
}

export async function getOperators(req: Request, res: Response) {
  return respond(req, res, () => getOperatorApplications(req.query));
}

export async function updateOperator(req: Request, res: Response) {
  const admin = getAdmin(req, res);
  if (!admin) return;
  if (admin.isDemoAccount) {
    res.status(403).json({ success: false, message: "Demo admin accounts have read-only access." });
    return;
  }
  const operatorId = req.params.operatorId;
  if (typeof operatorId !== "string") {
    res.status(400).json({ success: false, message: "A valid operator ID is required." });
    return;
  }
  return respond(req, res, () => reviewOperatorApplication(operatorId, req.body));
}

export async function getUsers(req: Request, res: Response) {
  return respond(req, res, () => getAdminUsers(req.query));
}

export async function updateUserRole(req: Request, res: Response) {
  const admin = getAdmin(req, res);
  if (!admin) return;
  if (admin.isDemoAccount) {
    res.status(403).json({ success: false, message: "Demo admin accounts have read-only access." });
    return;
  }
  const userId = req.params.userId;
  if (typeof userId !== "string") {
    res.status(400).json({ success: false, message: "A valid user ID is required." });
    return;
  }
  return respond(req, res, () => changeAdminManagedUserRole(userId, req.body));
}

export async function getTransactions(req: Request, res: Response) {
  return respond(req, res, () => getAdminPaymentAudit(req.query));
}
import type {} from "../../types/express.ts";
