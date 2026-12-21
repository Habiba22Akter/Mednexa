import type { Request, Response } from "express";
import { searchDoctors } from "./doctors.service.ts";

export async function getDoctors(req: Request, res: Response): Promise<void> {
  const result = await searchDoctors(req.query);
  res.status(200).json({
    success: true,
    data: result.doctors,
    pagination: result.pagination,
  });
}
