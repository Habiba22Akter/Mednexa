import { ObjectId } from "mongodb";
import { AuthRequestError } from "../auth/auth.service.ts";
import { listAvailabilitySlots } from "../appointments/appointment.model.ts";
import { findDoctorById } from "../doctors/doctors.model.ts";

function readDate(value: unknown, fallback: Date, field: string) {
  if (value === undefined) return fallback;
  if (typeof value !== "string") {
    throw new AuthRequestError(`${field} must be an ISO date.`, 400);
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new AuthRequestError(`${field} must be a valid ISO date.`, 400);
  }
  return date;
}

export async function getAvailableSlots(query: Record<string, unknown>) {
  const doctorId = query.doctorId;
  if (typeof doctorId !== "string" || !ObjectId.isValid(doctorId)) {
    throw new AuthRequestError("A valid doctorId is required.", 400);
  }

  const now = new Date();
  const from = readDate(query.from, now, "from");
  const to = readDate(query.to, new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000), "to");
  if (to <= from || to.getTime() - from.getTime() > 90 * 24 * 60 * 60 * 1000) {
    throw new AuthRequestError("The availability range must be within 90 days.", 400);
  }

  const slots = await listAvailabilitySlots(new ObjectId(doctorId), from, to);
  const doctor = await findDoctorById(doctorId);
  if (!doctor || doctor.isVerified !== true || doctor.isSuspended === true) {
    throw new AuthRequestError("This specialist is not available for booking.", 404);
  }
  return slots.map((slot) => ({
    id: slot._id.toHexString(),
    doctorId: slot.doctorId.toHexString(),
    startsAt: slot.startsAt.toISOString(),
    endsAt: slot.endsAt.toISOString(),
    consultationFee: slot.consultationFee ?? doctor?.consultationFee ?? null,
    currency: (doctor?.currency ?? "bdt").toUpperCase(),
    mode: slot.mode ?? "online",
    isDemo: slot.isDemo === true,
  }));
}
