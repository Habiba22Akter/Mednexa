import { Router } from "express";
import { getDoctor, getDoctors, getFeaturedDoctors } from "./doctors.controller.ts";

export const doctorsRouter = Router();

doctorsRouter.get("/featured", getFeaturedDoctors);
doctorsRouter.get("/:id", getDoctor);
doctorsRouter.get("/", getDoctors);
