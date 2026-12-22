import { AuthRequestError } from "../auth/auth.service.ts";
import { createSupportTicket } from "./support.model.ts";
import type { SupportTicket } from "./support.model.ts";

function readString(value: unknown, field: string, maximum: number) {
  if (typeof value !== "string" || !value.trim() || value.trim().length > maximum) {
    throw new AuthRequestError(`${field} is required and must be at most ${maximum} characters.`, 400);
  }
  return value.trim();
}

export async function submitSupportTicket(input: unknown) {
  if (typeof input !== "object" || input === null || Array.isArray(input)) {
    throw new AuthRequestError("Request body must be a JSON object.", 400);
  }
  const body = input as Record<string, unknown>;
  const name = readString(body.name, "Name", 100);
  const email = readString(body.email, "Email", 254).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new AuthRequestError("Enter a valid email address.", 400);
  }

  return createSupportTicket({
    name,
    email,
    subject: readString(body.subject, "Subject", 120),
    message: readString(body.message, "Message", 4000),
  } satisfies Omit<SupportTicket, "status" | "createdAt">);
}
