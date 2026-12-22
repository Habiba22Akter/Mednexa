import { Router } from "express";
import { getDoctor, getDoctorFilterOptions, getDoctors, getFeaturedDoctors } from "./doctors.controller.ts";

export const doctorsRouter = Router();

doctorsRouter.get("/featured", getFeaturedDoctors);
doctorsRouter.get("/filters", getDoctorFilterOptions);
doctorsRouter.get("/:id", getDoctor);
doctorsRouter.get("/", getDoctors);
