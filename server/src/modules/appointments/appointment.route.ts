import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { requireAuth, requireRoles } from "../../middleware/auth.middleware.ts";
import { requireClientOrigin } from "../../middleware/client-origin.middleware.ts";
import {
  createAppointment,
  getAppointmentPaymentStatus,
  getAppointments,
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
