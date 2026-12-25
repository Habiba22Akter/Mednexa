import type { Request, Response } from "express";
import { AuthRequestError } from "../auth/auth.service.ts";
import { addMySavedSpecialist, deleteMySavedSpecialist, getMySavedSpecialists } from "./saved-specialists.service.ts";

function patientId(req: Request, res: Response) {
  if (req.authUser?.role === "patient") return req.authUser.id;
  res.status(req.authUser ? 403 : 401).json({
    success: false,
    message: req.authUser ? "Patient access is required." : "Authentication is required.",
  });
  return null;
}

async function respond(res: Response, action: () => Promise<unknown>, status = 200) {
  try {
    res.status(status).json({ success: true, data: await action() });
  } catch (error) {
    if (error instanceof AuthRequestError) {
      res.status(error.statusCode).json({ success: false, message: error.message });
      return;
    }
    throw error;
  }
}

export async function listMine(req: Request, res: Response) {
  const id = patientId(req, res);
  if (id) await respond(res, () => getMySavedSpecialists(id));
}

export async function saveMine(req: Request, res: Response) {
  const id = patientId(req, res);
  if (id) await respond(res, () => addMySavedSpecialist(id, req.body?.doctorId), 201);
}

export async function unsaveMine(req: Request, res: Response) {
  const id = patientId(req, res);
  if (id) await respond(res, () => deleteMySavedSpecialist(id, req.params.doctorId));
}
import type {} from "../../types/express.ts";
