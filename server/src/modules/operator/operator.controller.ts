import type { Request, Response } from "express";
import type { PublicAuthAccount } from "../auth/auth.service.ts";
import { AuthRequestError } from "../auth/auth.service.ts";
import {
  collectInPersonPayment,
  createOperatorSlot,
  editOperatorSlot,
  getOperatorAnalytics,
  getOperatorDashboard,
  getOperatorQueue,
  getOperatorSlots,
  removeOperatorSlot,
  saveOperatorClinicalRecord,
  setOperatorAttendance,
  setOperatorProgress,
} from "./operator.service.ts";

function getOperator(req: Request, res: Response): PublicAuthAccount | null {
  if (req.authUser?.role === "operator") return req.authUser;
  res.status(req.authUser ? 403 : 401).json({
    success: false,
    message: req.authUser ? "Operator access is required." : "Authentication is required.",
  });
  return null;
}

async function respondWithOperatorData(
  req: Request,
  res: Response,
  action: (operator: PublicAuthAccount) => Promise<unknown>,
) {
  const operator = getOperator(req, res);
  if (!operator) return;
  try {
    const data = await action(operator);
    res.status(200).json({ success: true, data });
  } catch (error) {
    if (error instanceof AuthRequestError) {
      res.status(error.statusCode).json({ success: false, message: error.message });
      return;
    }
    throw error;
  }
}

export async function getDashboard(req: Request, res: Response) {
  return respondWithOperatorData(req, res, getOperatorDashboard);
}

export async function getSlots(req: Request, res: Response) {
  return respondWithOperatorData(req, res, getOperatorSlots);
}

export async function createSlot(req: Request, res: Response) {
  return respondWithOperatorData(req, res, (operator) =>
    createOperatorSlot(operator, req.body),
  );
}

export async function updateSlot(req: Request, res: Response) {
  const slotId = req.params.slotId;
  if (typeof slotId !== "string") {
    res.status(400).json({ success: false, message: "A valid slot ID is required." });
    return;
  }
  return respondWithOperatorData(req, res, (operator) =>
    editOperatorSlot(operator, slotId, req.body),
  );
}

export async function deleteSlot(req: Request, res: Response) {
  const slotId = req.params.slotId;
  if (typeof slotId !== "string") {
    res.status(400).json({ success: false, message: "A valid slot ID is required." });
    return;
  }
  return respondWithOperatorData(req, res, (operator) =>
    removeOperatorSlot(operator, slotId),
  );
}

export async function getAppointments(req: Request, res: Response) {
  return respondWithOperatorData(req, res, getOperatorQueue);
}

export async function updateAttendance(req: Request, res: Response) {
  const appointmentId = req.params.appointmentId;
  if (typeof appointmentId !== "string") {
    res.status(400).json({ success: false, message: "A valid appointment ID is required." });
    return;
  }
  return respondWithOperatorData(req, res, (operator) =>
    setOperatorAttendance(operator, appointmentId, req.body?.attendanceStatus),
  );
}

export async function updateProgress(req: Request, res: Response) {
  const appointmentId = req.params.appointmentId;
  if (typeof appointmentId !== "string") {
    res.status(400).json({ success: false, message: "A valid appointment ID is required." });
    return;
  }
  return respondWithOperatorData(req, res, (operator) =>
    setOperatorProgress(operator, appointmentId, req.body?.consultationStatus),
  );
}

export async function updateClinicalRecord(req: Request, res: Response) {
  const appointmentId = req.params.appointmentId;
  if (typeof appointmentId !== "string") {
    res.status(400).json({ success: false, message: "A valid appointment ID is required." });
    return;
  }
  return respondWithOperatorData(req, res, (operator) =>
    saveOperatorClinicalRecord(operator, appointmentId, req.body),
  );
}

export async function recordInPersonPayment(req: Request, res: Response) {
  const appointmentId = req.params.appointmentId;
  if (typeof appointmentId !== "string") {
    res.status(400).json({ success: false, message: "A valid appointment ID is required." });
    return;
  }
  return respondWithOperatorData(req, res, (operator) =>
    collectInPersonPayment(operator, appointmentId),
  );
}

export async function getAnalytics(req: Request, res: Response) {
  return respondWithOperatorData(req, res, getOperatorAnalytics);
}
import type {} from "../../types/express.ts";
