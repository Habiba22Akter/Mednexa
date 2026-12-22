import { ObjectId } from "mongodb";
import Stripe from "stripe";
import type { PublicAuthAccount } from "../auth/auth.service.ts";
import { AuthRequestError } from "../auth/auth.service.ts";
import { findAuthAccountById } from "../auth/auth.model.ts";
import { findDoctorById } from "../doctors/doctors.model.ts";
import {
  attachAppointmentToSlot,
  createAppointment,
  findAppointmentBySlotId,
  findAppointmentById,
  findAppointmentByIdForPatient,
  findAppointmentByStripeSession,
  findAppointmentByStripeSessionForPatient,
  findAvailabilitySlot,
  hasConfirmedDoctorSlotCollision,
  listPatientAppointments,
  markStripeAppointmentPaid,
  markAvailabilitySlotBookedWithoutPayment,
  releaseAppointmentSlot,
  releaseCancelledAppointmentSlot,
  releaseExpiredAvailabilitySlot,
  releaseSlotAfterPaymentExpiry,
  reserveAvailabilitySlot,
  saveAppointmentFeedback,
  setAppointmentStatus,
  setStripeSession,
  updateSlotAfterPayment,
} from "./appointment.model.ts";

const HOLD_MINUTES = 35;

export class PaymentConfigurationError extends Error {
  public readonly statusCode = 503;

  constructor(message: string) {
    super(message);
    this.name = "PaymentConfigurationError";
  }
}

function readPatientContext(value: unknown, field: string) {
  if (value === undefined) return "";
  if (typeof value !== "string") throw new AuthRequestError(`${field} must be text.`, 400);
  const text = value.trim();
  if (text.length > 5000) throw new AuthRequestError(`${field} must be 5,000 characters or fewer.`, 400);
  return text;
}

export class PaymentProviderError extends Error {
  public readonly statusCode = 502;

  constructor(message: string) {
    super(message);
    this.name = "PaymentProviderError";
  }
}

let stripeClient: Stripe | undefined;

function getStripeClient(requireEnabledCheckout = true) {
  if (requireEnabledCheckout && process.env.STRIPE_CHECKOUT_ENABLED !== "true") {
    throw new PaymentConfigurationError("Stripe checkout is disabled until an eligible account is configured.");
  }
  const secretKey = process.env.STRIPE_SECRET_KEY;
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secretKey || !webhookSecret) {
    throw new PaymentConfigurationError("Stripe secret and webhook keys are required to enable checkout.");
  }
  stripeClient ??= new Stripe(secretKey);
  return stripeClient;
}

export function isStripeCheckoutAvailable() {
  return (
    process.env.STRIPE_CHECKOUT_ENABLED === "true" &&
    Boolean(process.env.STRIPE_SECRET_KEY) &&
    Boolean(process.env.STRIPE_WEBHOOK_SECRET)
  );
}

export function verifyStripeWebhook(body: Buffer, signature: string) {
  const stripe = getStripeClient(false);
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!webhookSecret) {
    throw new PaymentConfigurationError("STRIPE_WEBHOOK_SECRET is not configured.");
  }
  return stripe.webhooks.constructEvent(body, signature, webhookSecret);
}

function getConfiguredClientOrigin(origin: string | undefined) {
  const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:3000")
    .split(",")
    .map((value) => value.trim().replace(/\/$/, ""))
    .filter(Boolean);
  if (origin && allowedOrigins.includes(origin.replace(/\/$/, ""))) {
    return origin.replace(/\/$/, "");
  }
  return allowedOrigins[0] ?? "http://localhost:3000";
}

async function releaseExpiredHoldSafely(slotId: ObjectId, slotStatus: string, holdExpiresAt?: Date) {
  if (slotStatus !== "held" || !holdExpiresAt || holdExpiresAt > new Date()) return;

  const appointment = await findAppointmentBySlotId(slotId);
  if (!appointment) {
    await releaseExpiredAvailabilitySlot(slotId);
    return;
  }

  if (!appointment.stripeSessionId) {
    throw new AuthRequestError("The previous payment is still being initialized. Try again shortly.", 409);
  }

  const stripe = getStripeClient();
  let session: Stripe.Checkout.Session;
  try {
    session = await stripe.checkout.sessions.retrieve(appointment.stripeSessionId);
    if (session.status === "open") {
      session = await stripe.checkout.sessions.expire(appointment.stripeSessionId);
    }
  } catch (error) {
    console.error("Could not verify an expired Stripe checkout:", error instanceof Error ? error.name : "Unknown error.");
    throw new PaymentProviderError("The previous payment is still being verified. Try again shortly.");
  }

  if (session.status === "complete" && session.payment_status === "paid") {
    const result = await markStripeAppointmentPaid(
      appointment._id,
      typeof session.payment_intent === "string" ? session.payment_intent : session.payment_intent?.id,
    );
    if (result.modifiedCount === 1) {
      await updateSlotAfterPayment(slotId, appointment._id);
    }
    throw new AuthRequestError("This time slot has already been paid for.", 409);
  }
  if (session.status !== "expired") {
    throw new AuthRequestError("This time slot is still awaiting payment confirmation.", 409);
  }

  await setAppointmentStatus(appointment._id, "cancelled");
  await releaseSlotAfterPaymentExpiry(slotId, appointment._id);
}

export async function createAppointmentCheckout(
  patient: PublicAuthAccount,
  slotIdValue: unknown,
  clientOrigin: string | undefined,
  patientContext?: { medicalHistory?: unknown; symptoms?: unknown },
) {
  if (typeof slotIdValue !== "string" || !ObjectId.isValid(slotIdValue)) {
    throw new AuthRequestError("Choose a valid available time slot.", 400);
  }

  const slotId = new ObjectId(slotIdValue);
  const slot = await findAvailabilitySlot(slotIdValue);
  if (!slot || slot.startsAt <= new Date()) {
    throw new AuthRequestError("This time slot is no longer available.", 409);
  }
  const doctor = await findDoctorById(slot.doctorId.toHexString());
  if (!doctor || doctor.isVerified !== true || doctor.isSuspended === true) {
    throw new AuthRequestError("This specialist is not available for booking.", 404);
  }
  if (await hasConfirmedDoctorSlotCollision(doctor._id, slot.startsAt, slot.endsAt)) {
    throw new AuthRequestError("This specialist already has a confirmed appointment during that time.", 409);
  }
  const mode = slot.mode ?? "online";
  if (mode !== "online" && mode !== "in_person") {
    throw new AuthRequestError("This time slot has an invalid consultation mode.", 409);
  }
  const consultationFee = doctor.consultationFee;
  if (!Number.isFinite(consultationFee) || consultationFee <= 0) {
    throw new AuthRequestError("This specialist does not have a valid consultation fee.", 400);
  }

  const amount = Math.round(consultationFee * 100);
  if (!Number.isSafeInteger(amount) || amount < 1) {
    throw new AuthRequestError("The consultation fee is not valid for payment.", 400);
  }
  const currency = (doctor.currency || process.env.STRIPE_CURRENCY || "bdt").toLowerCase();
  if (!/^[a-z]{3}$/.test(currency)) {
    throw new AuthRequestError("The consultation currency must be a three-letter ISO code.", 400);
  }
  const stripe = mode === "online" ? getStripeClient() : null;

  const patientId = new ObjectId(patient.id);
  await releaseExpiredHoldSafely(slotId, slot.status, slot.holdExpiresAt);

  const holdExpiresAt = new Date(Date.now() + HOLD_MINUTES * 60 * 1000);
  const reserved = await reserveAvailabilitySlot(slotId, patientId, holdExpiresAt);
  if (!reserved) {
    throw new AuthRequestError("This time slot was just booked by another patient.", 409);
  }

  let appointmentId: ObjectId | undefined;
  let checkoutSession: Stripe.Checkout.Session | undefined;
  try {
    const appointment = await createAppointment({
      patientId,
      doctorId: doctor._id,
      slotId,
      status: mode === "online" ? "pending_payment" : "in_person_unpaid",
      amount,
      currency,
      mode,
      consultationStatus: "pending",
      patientMedicalHistory: readPatientContext(patientContext?.medicalHistory, "Medical history"),
      patientSymptoms: readPatientContext(patientContext?.symptoms, "Current symptoms"),
    });
    appointmentId = appointment._id;
    await attachAppointmentToSlot(slotId, patientId, appointment._id);

    if (mode === "in_person") {
      const booked = await markAvailabilitySlotBookedWithoutPayment(
        slotId,
        patientId,
        appointment._id,
      );
      if (booked.modifiedCount !== 1) {
        throw new Error("The in-person appointment slot could not be confirmed.");
      }
      return {
        appointmentId: appointment._id.toHexString(),
        paymentRequired: false,
      };
    }

    if (!stripe) throw new Error("Stripe is required for online appointments.");
    const clientUrl = getConfiguredClientOrigin(clientOrigin);
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      customer_email: patient.email,
      line_items: [
        {
          price_data: {
            currency,
            unit_amount: amount,
            product_data: {
              name: `Consultation with ${doctor.name}${doctor.isDemo ? " (Demo)" : ""}`,
            },
          },
          quantity: 1,
        },
      ],
      success_url: `${clientUrl}/appointments/payment/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${clientUrl}/appointments/payment/cancel?doctorId=${doctor._id.toHexString()}`,
      expires_at: Math.floor(holdExpiresAt.getTime() / 1000),
      metadata: {
        appointmentId: appointment._id.toHexString(),
        slotId: slotId.toHexString(),
      },
    });
    checkoutSession = session;
    await setStripeSession(appointment._id, session.id);
    if (!session.url) {
      throw new Error("Stripe did not return a Checkout URL.");
    }

    return {
      appointmentId: appointment._id.toHexString(),
      checkoutUrl: session.url,
      paymentRequired: true,
      holdExpiresAt: holdExpiresAt.toISOString(),
    };
  } catch (error) {
    if (stripe && checkoutSession?.status === "open") {
      try {
        await stripe.checkout.sessions.expire(checkoutSession.id);
      } catch (expireError) {
        console.error("Could not expire a failed Stripe checkout:", expireError instanceof Error ? expireError.name : "Unknown error.");
        throw new PaymentProviderError(
          "Checkout could not be finalized; the appointment slot remains on hold until payment expiry is verified.",
        );
      }
    }
    if (appointmentId) {
      const statusResult = await setAppointmentStatus(
        appointmentId,
        mode === "in_person" ? "cancelled" : "payment_failed",
      );
      if (mode === "in_person" && statusResult.modifiedCount === 1) {
        try {
          await releaseCancelledAppointmentSlot(slotId, appointmentId);
        } catch (releaseError) {
          console.error(
            "Could not release a failed in-person slot booking:",
            releaseError instanceof Error ? releaseError.name : "Unknown error.",
          );
        }
      }
    }
    try {
      await releaseAppointmentSlot(slotId, patientId, appointmentId);
    } catch (releaseError) {
      console.error(
        "Could not release reserved appointment slot:",
        releaseError instanceof Error ? releaseError.name : "Unknown error.",
      );
    }
    if (error instanceof AuthRequestError || error instanceof PaymentConfigurationError) throw error;
    if (mode === "in_person") {
      console.error("In-person appointment creation failed:", error instanceof Error ? error.name : "Unknown error.");
      throw error;
    }
    console.error("Stripe Checkout session creation failed:", error instanceof Error ? error.name : "Unknown error.");
    throw new PaymentProviderError("Stripe Checkout could not be started. Please try again later.");
  }
}

export async function getMyAppointments(patientIdValue: string) {
  if (!ObjectId.isValid(patientIdValue)) return [];
  const appointments = await listPatientAppointments(new ObjectId(patientIdValue));
  return Promise.all(appointments.map(async (appointment) => {
    const [doctor, slot] = await Promise.all([
      findDoctorById(appointment.doctorId.toHexString()),
      findAvailabilitySlot(appointment.slotId.toHexString()),
    ]);
    return {
      id: appointment._id.toHexString(),
      doctorId: appointment.doctorId.toHexString(),
      doctorName: doctor?.name ?? "Specialist",
      slotId: appointment.slotId.toHexString(),
      startsAt: slot?.startsAt.toISOString() ?? null,
      endsAt: slot?.endsAt.toISOString() ?? null,
      status: appointment.status,
      consultationStatus: appointment.consultationStatus ?? "pending",
      prescriptionText: appointment.prescriptionText ?? "",
      consultationNotesText: appointment.consultationNotesText ?? "",
      feedbackRating: appointment.feedbackRating ?? null,
      mode: appointment.mode ?? slot?.mode ?? "online",
      amount: appointment.amount,
      currency: appointment.currency,
      createdAt: appointment.createdAt.toISOString(),
    };
  }));
}

export async function saveMyAppointmentFeedback(
  appointmentIdValue: string,
  patientIdValue: string,
  ratingValue: unknown,
) {
  if (!ObjectId.isValid(appointmentIdValue)) {
    throw new AuthRequestError("A valid appointment ID is required.", 400);
  }
  if (!ObjectId.isValid(patientIdValue)) {
    throw new AuthRequestError("A valid patient session is required.", 401);
  }
  if (typeof ratingValue !== "number" || !Number.isInteger(ratingValue) || ratingValue < 1 || ratingValue > 5) {
    throw new AuthRequestError("Feedback rating must be a whole number from 1 to 5.", 400);
  }

  const appointmentId = new ObjectId(appointmentIdValue);
  const result = await saveAppointmentFeedback(
    appointmentId,
    new ObjectId(patientIdValue),
    ratingValue,
  );
  if (result.modifiedCount !== 1) {
    const appointment = await findAppointmentByIdForPatient(
      appointmentId,
      new ObjectId(patientIdValue),
    );
    if (!appointment) throw new AuthRequestError("Appointment was not found.", 404);
    throw new AuthRequestError(
      "Feedback can be submitted once, after the consultation is completed.",
      409,
    );
  }
  return { appointmentId: appointmentId.toHexString(), rating: ratingValue };
}

export async function cancelMyAppointment(appointmentIdValue: string, patientIdValue: string) {
  if (!ObjectId.isValid(appointmentIdValue)) {
    throw new AuthRequestError("A valid appointment ID is required.", 400);
  }
  if (!ObjectId.isValid(patientIdValue)) {
    throw new AuthRequestError("A valid patient session is required.", 401);
  }

  const appointmentId = new ObjectId(appointmentIdValue);
  const patientId = new ObjectId(patientIdValue);
  const appointment = await findAppointmentByIdForPatient(appointmentId, patientId);
  if (!appointment) throw new AuthRequestError("Appointment was not found.", 404);
  if (appointment.status === "cancelled") {
    await releaseSlotAfterPaymentExpiry(appointment.slotId, appointment._id);
    return { id: appointment._id.toHexString(), status: appointment.status };
  }
  if (appointment.status === "in_person_unpaid") {
    const result = await setAppointmentStatus(appointmentId, "cancelled");
    if (result.modifiedCount !== 1) {
      throw new AuthRequestError("The appointment could not be cancelled. Refresh and try again.", 409);
    }
    await releaseCancelledAppointmentSlot(appointment.slotId, appointmentId);
    return { id: appointment._id.toHexString(), status: "cancelled" as const };
  }
  if (appointment.status !== "pending_payment") {
    throw new AuthRequestError("Only pending appointments can be cancelled.", 409);
  }
  if (!appointment.stripeSessionId) {
    throw new AuthRequestError("The payment session is still being initialized. Try again shortly.", 409);
  }

  const stripe = getStripeClient(false);
  let session: Stripe.Checkout.Session;
  try {
    session = await stripe.checkout.sessions.retrieve(appointment.stripeSessionId);
  } catch (error) {
    console.error("Could not verify the appointment payment session:", error instanceof Error ? error.name : "Unknown error.");
    throw new PaymentProviderError("The payment session could not be verified. Please try again.");
  }

  if (session.status === "open") {
    try {
      session = await stripe.checkout.sessions.expire(appointment.stripeSessionId);
    } catch (error) {
      console.error("Could not expire the appointment payment session:", error instanceof Error ? error.name : "Unknown error.");
      try {
        session = await stripe.checkout.sessions.retrieve(appointment.stripeSessionId);
      } catch (verificationError) {
        console.error("Could not recheck the appointment payment session:", verificationError instanceof Error ? verificationError.name : "Unknown error.");
        throw new PaymentProviderError("The payment session could not be verified. Please try again.");
      }
    }
  }

  if (session.status === "complete" && session.payment_status === "paid") {
    const result = await setAppointmentStatus(appointmentId, "confirmed");
    if (result.modifiedCount === 1) {
      await updateSlotAfterPayment(appointment.slotId, appointmentId);
    }
    throw new AuthRequestError("This appointment has already been paid and cannot be cancelled.", 409);
  }
  if (session.status !== "expired") {
    throw new AuthRequestError("The payment session is still being verified. Try again shortly.", 409);
  }

  const result = await setAppointmentStatus(appointmentId, "cancelled");
  if (result.modifiedCount !== 1) {
    const latestAppointment = await findAppointmentByIdForPatient(appointmentId, patientId);
    if (latestAppointment?.status === "confirmed") {
      await updateSlotAfterPayment(appointment.slotId, appointmentId);
      throw new AuthRequestError("This appointment has already been paid and cannot be cancelled.", 409);
    }
    if (latestAppointment?.status !== "cancelled") {
      throw new AuthRequestError("The appointment could not be cancelled. Refresh and try again.", 409);
    }
  }

  await releaseSlotAfterPaymentExpiry(appointment.slotId, appointmentId);
  return { id: appointment._id.toHexString(), status: "cancelled" as const };
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export async function getPaymentReceipt(appointmentIdValue: string, patientIdValue: string) {
  if (!ObjectId.isValid(appointmentIdValue)) {
    throw new AuthRequestError("A valid appointment ID is required.", 400);
  }
  if (!ObjectId.isValid(patientIdValue)) {
    throw new AuthRequestError("A valid patient session is required.", 401);
  }

  const appointment = await findAppointmentByIdForPatient(
    new ObjectId(appointmentIdValue),
    new ObjectId(patientIdValue),
  );
  if (!appointment) throw new AuthRequestError("Appointment was not found.", 404);
  if (appointment.status === "in_person_paid" && appointment.paidAt && appointment.paidBy) {
    const [doctor, slot, patient] = await Promise.all([
      findDoctorById(appointment.doctorId.toHexString()),
      findAvailabilitySlot(appointment.slotId.toHexString()),
      findAuthAccountById(patientIdValue),
    ]);
    const amount = new Intl.NumberFormat("en", {
      style: "currency",
      currency: appointment.currency.toUpperCase(),
    }).format(appointment.amount / 100);
    const html = `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Mednexa payment receipt</title>
<style>body{font-family:Arial,sans-serif;color:#0f172a;margin:0;padding:40px;background:#f8fafc}.receipt{max-width:680px;margin:auto;padding:32px;background:white;border:1px solid #e2e8f0;border-radius:16px}h1{color:#0f766e}dl{display:grid;grid-template-columns:180px 1fr;gap:12px}dt{color:#475569}dd{margin:0;font-weight:600}@media print{body{padding:0;background:white}.receipt{border:0}}</style></head>
<body><main class="receipt"><h1>Mednexa payment receipt</h1>
<p>In-person payment recorded by the clinic.</p>
<dl>
<dt>Receipt reference</dt><dd>${appointment._id.toHexString()}</dd>
<dt>Patient</dt><dd>${escapeHtml(patient?.name ?? "Patient")}</dd>
<dt>Specialist</dt><dd>${escapeHtml(doctor?.name ?? "Specialist")}</dd>
<dt>Clinic</dt><dd>${escapeHtml(doctor?.clinicAffiliation ?? doctor?.location ?? "Not specified")}</dd>
<dt>Appointment time</dt><dd>${slot?.startsAt.toISOString() ?? "Unavailable"}</dd>
<dt>Amount recorded</dt><dd>${escapeHtml(amount)}</dd>
<dt>Payment method</dt><dd>In person</dd>
<dt>Payment recorded at</dt><dd>${appointment.paidAt.toISOString()}</dd>
</dl><p>Keep this receipt for your records.</p></main></body></html>`;
    return {
      type: "download" as const,
      filename: `mednexa-receipt-${appointment._id.toHexString()}.html`,
      html,
    };
  }
  if (appointment.status !== "confirmed" || !appointment.stripeSessionId) {
    throw new AuthRequestError("A receipt is not available for this appointment.", 404);
  }

  const stripe = getStripeClient(false);
  let session: Stripe.Checkout.Session;
  try {
    session = await stripe.checkout.sessions.retrieve(appointment.stripeSessionId);
  } catch (error) {
    console.error("Could not retrieve the appointment payment receipt:", error instanceof Error ? error.name : "Unknown error.");
    throw new PaymentProviderError("The payment receipt could not be retrieved. Please try again.");
  }
  if (session.status !== "complete" || session.payment_status !== "paid") {
    throw new AuthRequestError("A receipt is not available for this appointment.", 404);
  }

  const paymentIntentId =
    typeof session.payment_intent === "string"
      ? session.payment_intent
      : session.payment_intent?.id;
  if (!paymentIntentId) throw new AuthRequestError("A receipt is not available for this appointment.", 404);

  let paymentIntent: Stripe.PaymentIntent;
  try {
    paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId, {
      expand: ["latest_charge"],
    });
  } catch (error) {
    console.error("Could not retrieve the appointment payment charge:", error instanceof Error ? error.name : "Unknown error.");
    throw new PaymentProviderError("The payment receipt could not be retrieved. Please try again.");
  }

  let charge: Stripe.Charge | null;
  if (typeof paymentIntent.latest_charge === "string") {
    try {
      charge = await stripe.charges.retrieve(paymentIntent.latest_charge);
    } catch (error) {
      console.error("Could not retrieve the appointment receipt charge:", error instanceof Error ? error.name : "Unknown error.");
      throw new PaymentProviderError("The payment receipt could not be retrieved. Please try again.");
    }
  } else {
    charge = paymentIntent.latest_charge;
  }

  if (!charge?.receipt_url) {
    throw new AuthRequestError("A receipt is not available for this appointment yet.", 404);
  }
  return { type: "redirect" as const, url: charge.receipt_url };
}

export async function getPaymentReturnStatus(sessionId: string, patientIdValue: string) {
  if (!ObjectId.isValid(patientIdValue)) {
    throw new AuthRequestError("A valid patient session is required.", 401);
  }
  const appointment = await findAppointmentByStripeSessionForPatient(
    sessionId,
    new ObjectId(patientIdValue),
  );
  if (!appointment) throw new AuthRequestError("Payment session was not found.", 404);
  return {
    id: appointment._id.toHexString(),
    status: appointment.status,
  };
}

export async function processStripeWebhook(event: Stripe.Event) {
  if (!event.type.startsWith("checkout.session.")) return;
  const session = event.data.object as Stripe.Checkout.Session;

  const appointmentId = session.metadata?.appointmentId;
  const appointment =
    (await findAppointmentByStripeSession(session.id)) ??
    (appointmentId ? await findAppointmentById(appointmentId) : null);
  if (!appointment) return;
  if (appointment.stripeSessionId && appointment.stripeSessionId !== session.id) return;

  if (
    (event.type === "checkout.session.completed" && session.payment_status === "paid") ||
    event.type === "checkout.session.async_payment_succeeded"
  ) {
    const result = await markStripeAppointmentPaid(
      appointment._id,
      typeof session.payment_intent === "string" ? session.payment_intent : session.payment_intent?.id,
    );
    if (result.modifiedCount === 1) {
      await updateSlotAfterPayment(appointment.slotId, appointment._id);
    }
  } else if (
    event.type === "checkout.session.expired" ||
    event.type === "checkout.session.async_payment_failed"
  ) {
    const result = await setAppointmentStatus(
      appointment._id,
      event.type === "checkout.session.expired" ? "cancelled" : "payment_failed",
    );
    if (result.modifiedCount === 1) {
      await releaseSlotAfterPaymentExpiry(appointment.slotId, appointment._id);
    }
  }
}
