import { Router } from "express";
import { requireAuth, requireRoles } from "../../middleware/auth.middleware.ts";
import { requireClientOrigin } from "../../middleware/client-origin.middleware.ts";
import { listMine, saveMine, unsaveMine } from "./saved-specialists.controller.ts";

export const savedSpecialistsRouter = Router();
savedSpecialistsRouter.use(requireAuth, requireRoles("patient"));
savedSpecialistsRouter.get("/mine", listMine);
savedSpecialistsRouter.post("/mine", requireClientOrigin, saveMine);
savedSpecialistsRouter.delete("/mine/:doctorId", requireClientOrigin, unsaveMine);
