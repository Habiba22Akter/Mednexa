import { Router } from "express";
import { getDoctors } from "./doctors.controller.ts";

export const doctorsRouter = Router();

doctorsRouter.get("/", getDoctors);
