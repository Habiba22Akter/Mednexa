import { ObjectId } from "mongodb";
import { AuthRequestError } from "../auth/auth.service.ts";
import { findDoctorById } from "../doctors/doctors.model.ts";
import {
  listSavedSpecialistIds,
  removeSavedSpecialist,
  saveSpecialist,
} from "./saved-specialists.model.ts";

function validDoctorId(value: unknown) {
  if (typeof value !== "string" || !ObjectId.isValid(value)) {
    throw new AuthRequestError("A valid specialist ID is required.", 400);
  }
  return new ObjectId(value);
}

export async function getMySavedSpecialists(patientId: string) {
  const ids = await listSavedSpecialistIds(new ObjectId(patientId));
  const doctors = await Promise.all(ids.map((id) => findDoctorById(id.toHexString())));
  return doctors
    .filter((doctor) => doctor?.isVerified === true && doctor.isSuspended !== true)
    .map((doctor) => {
      const { _id, operatorId: _operatorId, demoKey: _demoKey, ...publicFields } = doctor!;
      return { ...publicFields, id: _id.toHexString() };
    });
}

export async function addMySavedSpecialist(patientId: string, value: unknown) {
  const doctorId = validDoctorId(value);
  const doctor = await findDoctorById(doctorId.toHexString());
  if (!doctor || doctor.isVerified !== true || doctor.isSuspended === true) {
    throw new AuthRequestError("This specialist is not available to save.", 404);
  }
  await saveSpecialist(new ObjectId(patientId), doctorId);
  return { doctorId: doctorId.toHexString(), saved: true };
}

export async function deleteMySavedSpecialist(patientId: string, value: unknown) {
  const doctorId = validDoctorId(value);
  const removed = await removeSavedSpecialist(new ObjectId(patientId), doctorId);
  return { doctorId: doctorId.toHexString(), saved: false, removed };
}
