import { Router } from "express";
import { authRouter } from "../modules/auth/auth.route.ts";
import { availabilityRouter } from "../modules/availability/availability.route.ts";
import { doctorsRouter } from "../modules/doctors/doctors.route.ts";
import { trainRouter } from "../modules/train/train.route.ts";

const router = Router();

router.get("/health", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "Backend is healthy.",
    service: "Mednexa API",
    timestamp: new Date().toISOString(),
  });
});

router.use("/auth", authRouter);

router.use('/trains', trainRouter);

router.use('/availability', availabilityRouter);

router.use('/doctors', doctorsRouter);

export default router;