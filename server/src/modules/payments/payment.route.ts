import { Router } from "express";
import {
  getPaymentStatus,
  handleStripeWebhook,
} from "../appointments/appointment.controller.ts";

export const paymentRouter = Router();

paymentRouter.get("/status", getPaymentStatus);
paymentRouter.post("/webhook", handleStripeWebhook);
