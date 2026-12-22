import type { Request, Response } from "express";
import {
  AuthRequestError,
  type PublicAuthAccount,
} from "../auth/auth.service.ts";
import {
  cancelMyAppointment,
  createAppointmentCheckout,
  getMyAppointments,
  getPaymentReceiptUrl,
  getPaymentReturnStatus,
  isStripeCheckoutAvailable,
  processStripeWebhook,
  PaymentConfigurationError,
  PaymentProviderError,
  verifyStripeWebhook,
} from "./appointment.service.ts";

function getPatient(req: Request, res: Response): PublicAuthAccount | null {
  if (req.authUser?.role === "patient") return req.authUser;
  res.status(req.authUser ? 403 : 401).json({
    success: false,
    message: req.authUser ? "Patient access is required." : "Authentication is required.",
  });
  return null;
}

export async function createAppointment(req: Request, res: Response) {
  const patient = getPatient(req, res);
  if (!patient) return;

  try {
    const result = await createAppointmentCheckout(
      patient,
      req.body?.slotId,
      req.get("origin"),
    );
    res.status(201).json({ success: true, ...result });
  } catch (error) {
    if (
      error instanceof AuthRequestError ||
      error instanceof PaymentConfigurationError ||
      error instanceof PaymentProviderError
    ) {
      res.status(error.statusCode).json({ success: false, message: error.message });
      return;
    }
    console.error("Appointment checkout failed:", error instanceof Error ? error.name : "Unknown error.");
    res.status(500).json({ success: false, message: "Appointment checkout could not be started." });
  }
}

export async function getAppointments(req: Request, res: Response) {
  const patient = getPatient(req, res);
  if (!patient) return;
  const data = await getMyAppointments(patient.id);
  res.status(200).json({ success: true, data });
}

export async function cancelAppointment(req: Request, res: Response) {
  const patient = getPatient(req, res);
  if (!patient) return;
  const appointmentId = req.params.appointmentId;
  if (typeof appointmentId !== "string") {
    res.status(400).json({ success: false, message: "A valid appointment ID is required." });
    return;
  }

  try {
    const data = await cancelMyAppointment(appointmentId, patient.id);
    res.status(200).json({ success: true, data });
  } catch (error) {
    if (
      error instanceof AuthRequestError ||
      error instanceof PaymentConfigurationError ||
      error instanceof PaymentProviderError
    ) {
      res.status(error.statusCode).json({ success: false, message: error.message });
      return;
    }
    throw error;
  }
}

export async function getAppointmentReceipt(req: Request, res: Response) {
  const patient = getPatient(req, res);
  if (!patient) return;
  const appointmentId = req.params.appointmentId;
  if (typeof appointmentId !== "string") {
    res.status(400).json({ success: false, message: "A valid appointment ID is required." });
    return;
  }

  try {
    const receiptUrl = await getPaymentReceiptUrl(appointmentId, patient.id);
    res.redirect(302, receiptUrl);
  } catch (error) {
    if (
      error instanceof AuthRequestError ||
      error instanceof PaymentConfigurationError ||
      error instanceof PaymentProviderError
    ) {
      res.status(error.statusCode).json({ success: false, message: error.message });
      return;
    }
    throw error;
  }
}

export async function getAppointmentPaymentStatus(req: Request, res: Response) {
  const patient = getPatient(req, res);
  if (!patient) return;
  const sessionId = req.params.sessionId;
  if (typeof sessionId !== "string") {
    res.status(400).json({ success: false, message: "A valid Stripe session ID is required." });
    return;
  }
  try {
    const data = await getPaymentReturnStatus(sessionId, patient.id);
    res.status(200).json({ success: true, data });
  } catch (error) {
    if (error instanceof AuthRequestError) {
      res.status(error.statusCode).json({ success: false, message: error.message });
      return;
    }
    throw error;
  }
}

export function getPaymentStatus(_req: Request, res: Response) {
  res.status(200).json({ success: true, checkoutEnabled: isStripeCheckoutAvailable() });
}

export async function handleStripeWebhook(req: Request, res: Response) {
  const signature = req.get("stripe-signature");
  if (!Buffer.isBuffer(req.body) || !signature) {
    res.status(400).json({ success: false, message: "A signed Stripe webhook is required." });
    return;
  }

  try {
    const event = verifyStripeWebhook(req.body, signature);
    await processStripeWebhook(event);
    res.status(200).json({ received: true });
  } catch (error) {
    if (error instanceof PaymentConfigurationError || error instanceof PaymentProviderError) {
      res.status(error.statusCode).json({ success: false, message: error.message });
      return;
    }
    if (error instanceof Error && error.name === "StripeSignatureVerificationError") {
      res.status(400).json({ success: false, message: "Stripe webhook signature is invalid." });
      return;
    }
    console.error("Stripe webhook handling failed:", error instanceof Error ? error.name : "Unknown error.");
    res.status(500).json({ success: false, message: "Stripe webhook could not be processed." });
  }
}
