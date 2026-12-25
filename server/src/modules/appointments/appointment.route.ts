import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { requireAuth, requireRoles } from "../../middleware/auth.middleware.ts";
import { requireClientOrigin } from "../../middleware/client-origin.middleware.ts";
import {
  cancelAppointment,
  createAppointment,
  getAppointmentReceipt,
  getAppointmentPaymentStatus,
  getAppointments,
  payAppointment,
  submitAppointmentFeedback,
} from "./appointment.controller.ts";

export const appointmentRouter = Router();

const bookingRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many booking attempts. Try again later." },
});

appointmentRouter.get("/mine", requireAuth, requireRoles("patient"), getAppointments);
appointmentRouter.patch(
  "/mine/:appointmentId/feedback",
  requireClientOrigin,
  requireAuth,
  requireRoles("patient"),
  submitAppointmentFeedback,
);
appointmentRouter.get(
  "/mine/:appointmentId/receipt",
  requireAuth,
  requireRoles("patient"),
  getAppointmentReceipt,
);
appointmentRouter.post(
  "/mine/:appointmentId/pay",
  requireClientOrigin,
  requireAuth,
  requireRoles("patient"),
  payAppointment,
);
appointmentRouter.post(
  "/mine/:appointmentId/cancel",
  requireClientOrigin,
  requireAuth,
  requireRoles("patient"),
  cancelAppointment,
);
appointmentRouter.get(
  "/payment/:sessionId",
  requireAuth,
  requireRoles("patient"),
  getAppointmentPaymentStatus,
);
appointmentRouter.post(
  "/",
  requireClientOrigin,
  requireAuth,
  requireRoles("patient"),
  bookingRateLimit,
  createAppointment,
);
