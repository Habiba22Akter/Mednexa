import { Router } from "express";
import { requireAuth, requireRoles } from "../../middleware/auth.middleware.ts";
import { requireClientOrigin } from "../../middleware/client-origin.middleware.ts";
import {
  createSlot,
  deleteSlot,
  getAnalytics,
  getAppointments,
  getDashboard,
  getSlots,
  recordInPersonPayment,
  updateAttendance,
  updateClinicalRecord,
  updateProgress,
  updateSlot,
} from "./operator.controller.ts";

export const operatorRouter = Router();

operatorRouter.use(requireAuth, requireRoles("operator"));
operatorRouter.get("/me", getDashboard);
operatorRouter.get("/me/slots", getSlots);
operatorRouter.post("/me/slots", requireClientOrigin, createSlot);
operatorRouter.patch("/me/slots/:slotId", requireClientOrigin, updateSlot);
operatorRouter.delete("/me/slots/:slotId", requireClientOrigin, deleteSlot);
operatorRouter.get("/me/appointments", getAppointments);
operatorRouter.patch(
  "/me/appointments/:appointmentId/attendance",
  requireClientOrigin,
  updateAttendance,
);
operatorRouter.patch(
  "/me/appointments/:appointmentId/progress",
  requireClientOrigin,
  updateProgress,
);
operatorRouter.patch(
  "/me/appointments/:appointmentId/clinical-record",
  requireClientOrigin,
  updateClinicalRecord,
);
operatorRouter.patch(
  "/me/appointments/:appointmentId/payment",
  requireClientOrigin,
  recordInPersonPayment,
);
operatorRouter.get("/me/analytics", getAnalytics);
