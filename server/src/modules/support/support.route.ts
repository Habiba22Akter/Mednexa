import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { requireClientOrigin } from "../../middleware/client-origin.middleware.ts";
import { createTicket } from "./support.controller.ts";

export const supportRouter = Router();

const ticketRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many support requests. Try again later." },
});

supportRouter.post("/tickets", requireClientOrigin, ticketRateLimit, createTicket);
