import { Router } from "express";
import { requireAuth, requireRoles } from "../../middleware/auth.middleware.ts";
import { requireClientOrigin } from "../../middleware/client-origin.middleware.ts";
import {
  getDoctors,
  getOperators,
  getOverview,
  getTransactions,
  getUsers,
  updateDoctor,
  updateOperator,
  updateUserRole,
} from "./admin.controller.ts";

export const adminRouter = Router();

adminRouter.use(requireAuth, requireRoles("admin"));
adminRouter.get("/overview", getOverview);
adminRouter.get("/doctors", getDoctors);
adminRouter.patch("/doctors/:doctorId", requireClientOrigin, updateDoctor);
adminRouter.get("/operators", getOperators);
adminRouter.patch("/operators/:operatorId", requireClientOrigin, updateOperator);
adminRouter.get("/users", getUsers);
adminRouter.patch("/users/:userId/role", requireClientOrigin, updateUserRole);
adminRouter.get("/transactions", getTransactions);
