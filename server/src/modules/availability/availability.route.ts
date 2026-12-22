import { Router, type Request, type Response } from "express";
import { AuthRequestError } from "../auth/auth.service.ts";
import { getAvailableSlots } from "./availability.service.ts";

export const availabilityRouter = Router();

async function loadSlots(req: Request, res: Response) {
  try {
    const data = await getAvailableSlots(req.query);
    res.status(200).json({ success: true, data });
  } catch (error) {
    if (error instanceof AuthRequestError) {
      res.status(error.statusCode).json({ success: false, message: error.message });
      return;
    }
    throw error;
  }
}

availabilityRouter.get("/", loadSlots);
availabilityRouter.get("/events", loadSlots);

