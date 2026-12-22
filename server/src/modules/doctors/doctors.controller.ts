import type { Request, Response } from "express";
import type { WithId } from "mongodb";
import { findDoctorById, findFeaturedDoctors, listDoctorFilterOptions } from "./doctors.model.ts";
import type { Doctor } from "./doctors.model.ts";
import { DoctorSearchValidationError, searchDoctors } from "./doctors.service.ts";

function toPublicDoctor(doctor: WithId<Doctor>) {
  const {
    _id,
    demoKey: _demoKey,
    operatorId: _operatorId,
    ...publicFields
  } = doctor;
  return { ...publicFields, id: _id.toHexString() };
}

export async function getDoctors(req: Request, res: Response): Promise<void> {
  const result = await searchDoctors(req.query);
  res.status(200).json({
    success: true,
    data: result.doctors.map(toPublicDoctor),
    pagination: result.pagination,
  });
}

export async function getDoctorFilterOptions(_req: Request, res: Response): Promise<void> {
  const data = await listDoctorFilterOptions();
  res.status(200).json({ success: true, data });
}

export async function getFeaturedDoctors(req: Request, res: Response): Promise<void> {
  const rawLimit = req.query.limit;
  if (rawLimit !== undefined && typeof rawLimit !== "string") {
    throw new DoctorSearchValidationError("limit must be a single integer.");
  }
  const limit = rawLimit === undefined ? 6 : Number(rawLimit);
  if (!Number.isInteger(limit) || limit < 1 || limit > 12) {
    throw new DoctorSearchValidationError("limit must be an integer between 1 and 12.");
  }

  const doctors = await findFeaturedDoctors(limit);
  res.status(200).json({ success: true, data: doctors.map(toPublicDoctor) });
}

export async function getDoctor(req: Request, res: Response): Promise<void> {
  const id = req.params.id;
  const doctor = typeof id === "string" ? await findDoctorById(id) : null;
  if (!doctor || doctor.isVerified !== true || doctor.isSuspended === true) {
    res.status(404).json({ success: false, message: "Specialist not found." });
    return;
  }
  res.status(200).json({ success: true, data: toPublicDoctor(doctor) });
}
