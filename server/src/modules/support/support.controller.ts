import type { Request, Response } from "express";
import { AuthRequestError } from "../auth/auth.service.ts";
import { sendSupportTicketEmail } from "./support.mailer.ts";
import { submitSupportTicket } from "./support.service.ts";

export async function createTicket(req: Request, res: Response) {
  try {
    const ticket = await submitSupportTicket(req.body);
    let emailSent = false;
    let emailWarning: string | undefined;

    try {
      await sendSupportTicketEmail(ticket);
      emailSent = true;
    } catch (error) {
      console.error("Support ticket email delivery failed:", error instanceof Error ? error.name : "Unknown error.");
      emailWarning = "The ticket was saved, but email notification is not configured or could not be sent.";
    }

    res.status(201).json({
      success: true,
      ticketId: ticket.id,
      emailSent,
      ...(emailWarning ? { emailWarning } : {}),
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
