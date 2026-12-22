import nodemailer from "nodemailer";
import type { SupportTicket } from "./support.model.ts";

export class SupportMailConfigurationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SupportMailConfigurationError";
  }
}

export function isSupportMailConfigured() {
  const port = Number(process.env.SMTP_PORT || 587);
  return Boolean(
    process.env.SMTP_HOST &&
    process.env.SMTP_USER &&
    process.env.SMTP_PASSWORD &&
    process.env.SMTP_FROM &&
    process.env.SUPPORT_EMAIL &&
    Number.isInteger(port) &&
    port >= 1 &&
    port <= 65535,
  );
}

export async function sendSupportTicketEmail(ticket: SupportTicket & { id?: string }) {
  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT || 587);
  const user = process.env.SMTP_USER;
  const password = process.env.SMTP_PASSWORD;
  const from = process.env.SMTP_FROM;
  const recipient = process.env.SUPPORT_EMAIL;

  if (
    !host ||
    !user ||
    !password ||
    !from ||
    !recipient ||
    !Number.isInteger(port) ||
    port < 1 ||
    port > 65535
  ) {
    throw new SupportMailConfigurationError("SMTP settings are incomplete.");
  }

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: process.env.SMTP_SECURE === "true",
    auth: { user, pass: password },
  });

  try {
    await transporter.sendMail({
      from,
      to: recipient,
      replyTo: ticket.email,
      subject: `[Mednexa support] ${ticket.subject}`,
      text: [
        `Ticket ID: ${ticket.id ?? "saved"}`,
        `From: ${ticket.name} <${ticket.email}>`,
        "",
        ticket.message,
      ].join("\n"),
    });
  } finally {
    transporter.close();
  }
}
