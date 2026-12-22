import { Router } from "express";
import { requireAuth, requireRoles } from "../../middleware/auth.middleware.ts";
import { getAnalytics } from "../operator/operator.controller.ts";

export const analyticsRouter = Router();
analyticsRouter.get("/operator", requireAuth, requireRoles("operator"), getAnalytics);
