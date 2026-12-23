import { Router } from "express";
import { authRouter } from "../modules/auth/auth.route.ts";
import { availabilityRouter } from "../modules/availability/availability.route.ts";
import { doctorsRouter } from "../modules/doctors/doctors.route.ts";
import { appointmentRouter } from "../modules/appointments/appointment.route.ts";
import { paymentRouter } from "../modules/payments/payment.route.ts";
import { supportRouter } from "../modules/support/support.route.ts";
import { trainRouter } from "../modules/train/train.route.ts";
import { operatorRouter } from "../modules/operator/operator.route.ts";
import { adminRouter } from "../modules/admin/admin.route.ts";
import { assistantRouter } from "../modules/assistant/assistant.route.ts";
import { analyticsRouter } from "../modules/analytics/analytics.route.ts";
import { savedSpecialistsRouter } from "../modules/saved-specialists/saved-specialists.route.ts";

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
router.use("/appointments", appointmentRouter);
router.use("/payments", paymentRouter);
router.use("/operators", operatorRouter);
router.use("/admin", adminRouter);
router.use("/assistant", assistantRouter);
router.use("/analytics", analyticsRouter);
router.use("/saved-specialists", savedSpecialistsRouter);

router.use('/trains', trainRouter);

router.use('/availability', availabilityRouter);

router.use('/doctors', doctorsRouter);

router.use("/support", supportRouter);

export default router;
