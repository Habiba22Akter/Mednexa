import type { Request, Response } from "express";
import { AuthRequestError } from "../auth/auth.service.ts";
import { isSupportMailConfigured, sendSupportTicketEmail } from "./support.mailer.ts";
import { submitSupportTicket } from "./support.service.ts";

export async function createTicket(req: Request, res: Response) {
  try {
    const ticket = await submitSupportTicket(req.body);
    let emailSent = false;
    if (isSupportMailConfigured()) {
      try {
        await sendSupportTicketEmail(ticket);
        emailSent = true;
      } catch (error) {
        console.error("Support ticket email delivery failed:", error instanceof Error ? error.name : "Unknown error.");
      }
    }

    res.status(201).json({
      success: true,
      ticketId: ticket.id,
      emailSent,
    });
  } catch (error) {
    if (error instanceof AuthRequestError) {
      res.status(error.statusCode).json({ success: false, message: error.message });
      return;
    }
    console.error("Support ticket submission failed:", error instanceof Error ? error.name : "Unknown error.");
    res.status(500).json({ success: false, message: "Support request could not be saved." });
  }
}
