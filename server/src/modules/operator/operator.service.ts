import { MongoServerError, ObjectId } from "mongodb";
import type { PublicAuthAccount } from "../auth/auth.service.ts";
import { AuthRequestError } from "../auth/auth.service.ts";
import { findAuthAccountById } from "../auth/auth.model.ts";
import {
  createDoctorSlot,
  deleteDoctorSlot,
  findAvailabilitySlot,
  findDoctorAppointment,
  findOverlappingAvailabilitySlot,
  getDoctorAppointmentAnalytics,
  listDoctorAppointments,
  listDoctorSlots,
  markInPersonPaymentReceived,
  updateDoctorAppointmentAttendance,
  updateOperatorClinicalRecord,
  updateDoctorAppointmentProgress,
  updateDoctorSlot,
  type AttendanceStatus,
  type AvailabilitySlot,
  type SlotMode,
} from "../appointments/appointment.model.ts";
import { findDoctorByOperatorId, type Doctor } from "../doctors/doctors.model.ts";

const MAX_SLOT_DURATION_MINUTES = 240;
const MAX_SCHEDULE_DAYS = 180;

async function getOperatorDoctor(operator: PublicAuthAccount) {
  if (operator.role !== "operator" || operator.operatorStatus !== "verified") {
    throw new AuthRequestError("A verified operator account is required.", 403);
  }
  if (!ObjectId.isValid(operator.id)) {
    throw new AuthRequestError("A valid operator session is required.", 401);
  }

  const doctor = await findDoctorByOperatorId(new ObjectId(operator.id));
  if (!doctor) {
    throw new AuthRequestError(
      "No specialist profile is linked to this account. Contact an administrator to complete the secure profile link.",
      409,
    );
  }
  if (doctor.isVerified !== true) {
    throw new AuthRequestError("The linked specialist profile must be verified before dashboard access.", 403);
  }
  if (doctor.isSuspended === true) {
    throw new AuthRequestError("The linked specialist profile is suspended.", 403);
  }
  if (!/^[a-z]{3}$/i.test(doctor.currency ?? "bdt")) {
    throw new AuthRequestError("The linked specialist profile has an invalid currency configuration.", 409);
  }
  return doctor;
}

function slotResponse(slot: AvailabilitySlot & { _id: ObjectId }, doctor: Doctor) {
  return {
    id: slot._id.toHexString(),
    doctorId: slot.doctorId.toHexString(),
    doctorName: doctor.name,
    clinicAffiliation: doctor.clinicAffiliation ?? doctor.location,
    startsAt: slot.startsAt.toISOString(),
    endsAt: slot.endsAt.toISOString(),
    consultationFee: doctor.consultationFee,
    currency: (doctor.currency ?? "bdt").toUpperCase(),
    mode: slot.mode ?? "online",
    status: slot.status,
    isDemo: slot.isDemo === true,
  };
}

function readSlotInput(body: unknown, profileFee: number) {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    throw new AuthRequestError("Slot details must be sent as a JSON object.", 400);
  }
  const input = body as Record<string, unknown>;
  if (typeof input.startsAt !== "string" || typeof input.endsAt !== "string") {
    throw new AuthRequestError("Choose a start and end date/time.", 400);
  }
  const startsAt = new Date(input.startsAt);
  const endsAt = new Date(input.endsAt);
  if (
    Number.isNaN(startsAt.getTime()) ||
    Number.isNaN(endsAt.getTime()) ||
    startsAt.getUTCSeconds() !== 0 ||
    startsAt.getUTCMilliseconds() !== 0 ||
    endsAt.getUTCSeconds() !== 0 ||
    endsAt.getUTCMilliseconds() !== 0
  ) {
    throw new AuthRequestError("Slot times must be valid minute-aligned dates.", 400);
  }

  const durationMinutes = (endsAt.getTime() - startsAt.getTime()) / 60_000;
  if (
    startsAt <= new Date() ||
    startsAt.getTime() > Date.now() + MAX_SCHEDULE_DAYS * 24 * 60 * 60 * 1000 ||
    durationMinutes < 15 ||
    durationMinutes > MAX_SLOT_DURATION_MINUTES
  ) {
    throw new AuthRequestError(
      `Slots must be within the next ${MAX_SCHEDULE_DAYS} days and last between 15 minutes and ${MAX_SLOT_DURATION_MINUTES} minutes.`,
      400,
    );
  }

  if (
    !Number.isFinite(profileFee) ||
    profileFee <= 0 ||
    profileFee > 1_000_000 ||
    Math.abs(profileFee * 100 - Math.round(profileFee * 100)) > 1e-8
  ) {
    throw new AuthRequestError("The linked doctor profile has an invalid consultation fee.", 409);
  }

  if (input.mode !== "online" && input.mode !== "in_person") {
    throw new AuthRequestError("Choose Online or In-Person for the consultation mode.", 400);
  }
  const occupancyKeys: number[] = [];
  for (let minute = startsAt.getTime(); minute < endsAt.getTime(); minute += 60_000) {
    occupancyKeys.push(minute);
  }
  return {
    startsAt,
    endsAt,
    consultationFee: profileFee,
    mode: input.mode as SlotMode,
    occupancyKeys,
  };
}

function isDuplicateSlotError(error: unknown) {
  return error instanceof MongoServerError && error.code === 11000;
}

async function assertNoOverlap(
  doctorId: ObjectId,
  startsAt: Date,
  endsAt: Date,
  excludeSlotId?: ObjectId,
) {
  if (await findOverlappingAvailabilitySlot(doctorId, startsAt, endsAt, excludeSlotId)) {
    throw new AuthRequestError("This time overlaps an existing slot for this specialist.", 409);
  }
}

export async function getOperatorDashboard(operator: PublicAuthAccount) {
  const doctor = await getOperatorDoctor(operator);
  return {
    doctorId: doctor._id.toHexString(),
    doctorName: doctor.name,
    department: doctor.department,
    clinicAffiliation: doctor.clinicAffiliation ?? doctor.location,
    location: doctor.location,
    consultationFee: doctor.consultationFee,
    currency: (doctor.currency ?? "bdt").toUpperCase(),
  };
}

export async function getOperatorSlots(operator: PublicAuthAccount) {
  const doctor = await getOperatorDoctor(operator);
  const now = new Date();
  const slots = await listDoctorSlots(
    doctor._id,
    new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000),
    new Date(now.getTime() + MAX_SCHEDULE_DAYS * 24 * 60 * 60 * 1000),
  );
  return slots.map((slot) => slotResponse(slot, doctor));
}

export async function createOperatorSlot(operator: PublicAuthAccount, body: unknown) {
  const doctor = await getOperatorDoctor(operator);
  const input = readSlotInput(body, doctor.consultationFee);
  await assertNoOverlap(doctor._id, input.startsAt, input.endsAt);

  try {
    const slot = await createDoctorSlot({
      doctorId: doctor._id,
      ...input,
      status: "available",
      isDemo: doctor.isDemo === true,
    });
    return slotResponse(slot, doctor);
  } catch (error) {
    if (isDuplicateSlotError(error)) {
      throw new AuthRequestError("This time overlaps an existing slot for this specialist.", 409);
    }
    throw error;
  }
}

export async function editOperatorSlot(
  operator: PublicAuthAccount,
  slotIdValue: string,
  body: unknown,
) {
  if (!ObjectId.isValid(slotIdValue)) throw new AuthRequestError("A valid slot ID is required.", 400);
  const doctor = await getOperatorDoctor(operator);
  const slotId = new ObjectId(slotIdValue);
  const input = readSlotInput(body, doctor.consultationFee);
  await assertNoOverlap(doctor._id, input.startsAt, input.endsAt, slotId);

  try {
    const result = await updateDoctorSlot(slotId, doctor._id, input);
    if (result.matchedCount !== 1) {
      const currentSlot = await findAvailabilitySlot(slotIdValue);
      if (!currentSlot || !currentSlot.doctorId.equals(doctor._id)) {
        throw new AuthRequestError("Slot was not found.", 404);
      }
      throw new AuthRequestError("Only future, available slots can be edited.", 409);
    }
  } catch (error) {
    if (isDuplicateSlotError(error)) {
      throw new AuthRequestError("This time overlaps an existing slot for this specialist.", 409);
    }
    throw error;
  }

  const slot = await findAvailabilitySlot(slotIdValue);
  if (!slot) throw new Error("Updated schedule slot could not be reloaded.");
  return slotResponse(slot, doctor);
}

export async function removeOperatorSlot(operator: PublicAuthAccount, slotIdValue: string) {
  if (!ObjectId.isValid(slotIdValue)) throw new AuthRequestError("A valid slot ID is required.", 400);
  const doctor = await getOperatorDoctor(operator);
  const slotId = new ObjectId(slotIdValue);
  const result = await deleteDoctorSlot(slotId, doctor._id);
  if (result.deletedCount === 1) return { id: slotIdValue };

  const currentSlot = await findAvailabilitySlot(slotIdValue);
  if (!currentSlot || !currentSlot.doctorId.equals(doctor._id)) {
    throw new AuthRequestError("Slot was not found.", 404);
  }
  throw new AuthRequestError("Only future, available slots can be removed.", 409);
}

export async function getOperatorQueue(operator: PublicAuthAccount) {
  const doctor = await getOperatorDoctor(operator);
  const appointments = await listDoctorAppointments(doctor._id);
  return Promise.all(
    appointments.map(async (appointment) => {
      const [patient, slot] = await Promise.all([
        findAuthAccountById(appointment.patientId.toHexString()),
        findAvailabilitySlot(appointment.slotId.toHexString()),
      ]);
      return {
        id: appointment._id.toHexString(),
        patient: patient
          ? {
              name: patient.name,
              email: patient.email,
              phoneNumber: patient.phoneNumber ?? null,
            }
          : { name: "Patient", email: null, phoneNumber: null },
        startsAt: slot?.startsAt.toISOString() ?? null,
        endsAt: slot?.endsAt.toISOString() ?? null,
        status: appointment.status,
        consultationStatus: appointment.consultationStatus ?? "pending",
        attendanceStatus: appointment.attendanceStatus ?? null,
        mode: appointment.mode ?? slot?.mode ?? "online",
        amount: appointment.amount,
        currency: appointment.currency.toUpperCase(),
        feedbackRating: appointment.feedbackRating ?? null,
        patientMedicalHistory: appointment.patientMedicalHistory ?? "",
        patientSymptoms: appointment.patientSymptoms ?? "",
        prescriptionText: appointment.prescriptionText ?? "",
        consultationNotesText: appointment.consultationNotesText ?? "",
      };
    }),
  );
}

export async function saveOperatorClinicalRecord(
  operator: PublicAuthAccount,
  appointmentIdValue: string,
  input: unknown,
) {
  const appointmentId = appointmentIdFrom(appointmentIdValue);
  const doctor = await getOperatorDoctor(operator);
  if (typeof input !== "object" || input === null || Array.isArray(input)) {
    throw new AuthRequestError("Clinical record fields are required.", 400);
  }
  const values = input as Record<string, unknown>;
  const prescriptionText = values.prescriptionText;
  const consultationNotesText = values.consultationNotesText;
  if (typeof prescriptionText !== "string" || typeof consultationNotesText !== "string") {
    throw new AuthRequestError("Prescription and consultation notes must be text.", 400);
  }
  if (prescriptionText.length > 5000 || consultationNotesText.length > 10000) {
    throw new AuthRequestError("Prescription must be at most 5,000 characters and notes at most 10,000 characters.", 400);
  }
  const result = await updateOperatorClinicalRecord(appointmentId, doctor._id, {
    prescriptionText: prescriptionText.trim(),
    consultationNotesText: consultationNotesText.trim(),
  });
  if (result.matchedCount !== 1) {
    const appointment = await findDoctorAppointment(appointmentId, doctor._id);
    if (!appointment) throw new AuthRequestError("Appointment was not found.", 404);
    throw new AuthRequestError("Clinical records can be saved after the consultation starts.", 409);
  }
  return { id: appointmentId.toHexString(), prescriptionText: prescriptionText.trim(), consultationNotesText: consultationNotesText.trim() };
}

function appointmentIdFrom(value: string) {
  if (!ObjectId.isValid(value)) throw new AuthRequestError("A valid appointment ID is required.", 400);
  return new ObjectId(value);
}

export async function setOperatorAttendance(
  operator: PublicAuthAccount,
  appointmentIdValue: string,
  value: unknown,
) {
  const appointmentId = appointmentIdFrom(appointmentIdValue);
  const doctor = await getOperatorDoctor(operator);
  if (value !== "attended" && value !== "no_show") {
    throw new AuthRequestError("Attendance must be marked attended or no-show.", 400);
  }
  const result = await updateDoctorAppointmentAttendance(
    appointmentId,
    doctor._id,
    value as AttendanceStatus,
  );
  if (result.modifiedCount !== 1) {
    const appointment = await findDoctorAppointment(appointmentId, doctor._id);
    if (!appointment) throw new AuthRequestError("Appointment was not found.", 404);
    throw new AuthRequestError("Attendance can only be marked before a consultation starts.", 409);
  }
  return { id: appointmentId.toHexString(), attendanceStatus: value };
}

export async function setOperatorProgress(
  operator: PublicAuthAccount,
  appointmentIdValue: string,
  value: unknown,
) {
  const appointmentId = appointmentIdFrom(appointmentIdValue);
  const doctor = await getOperatorDoctor(operator);
  if (value !== "in_progress" && value !== "completed") {
    throw new AuthRequestError("Consultation progress must be in-progress or completed.", 400);
  }
  const result = await updateDoctorAppointmentProgress(appointmentId, doctor._id, value);
  if (result.modifiedCount !== 1) {
    const appointment = await findDoctorAppointment(appointmentId, doctor._id);
    if (!appointment) throw new AuthRequestError("Appointment was not found.", 404);
    throw new AuthRequestError("This consultation cannot move to the requested status.", 409);
  }
  return { id: appointmentId.toHexString(), consultationStatus: value };
}

export async function collectInPersonPayment(
  operator: PublicAuthAccount,
  appointmentIdValue: string,
) {
  const appointmentId = appointmentIdFrom(appointmentIdValue);
  const doctor = await getOperatorDoctor(operator);
  const result = await markInPersonPaymentReceived(
    appointmentId,
    doctor._id,
    new ObjectId(operator.id),
  );
  if (result.modifiedCount !== 1) {
    const appointment = await findDoctorAppointment(appointmentId, doctor._id);
    if (!appointment) throw new AuthRequestError("Appointment was not found.", 404);
    throw new AuthRequestError("This appointment is not awaiting an in-person payment.", 409);
  }
  return { id: appointmentId.toHexString(), status: "in_person_paid" as const };
}

export async function getOperatorAnalytics(operator: PublicAuthAccount) {
  const doctor = await getOperatorDoctor(operator);
  return getDoctorAppointmentAnalytics([doctor._id]);
}
