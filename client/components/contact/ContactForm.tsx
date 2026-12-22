"use client";

import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { apiRequest } from "@/lib/api";

interface TicketResponse {
  success: boolean;
  ticketId: string;
  emailSent: boolean;
  emailWarning?: string;
}

export default function ContactForm() {
  const [submitting, setSubmitting] = useState(false);

  async function submitTicket(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setSubmitting(true);

    try {
      const response = await apiRequest<TicketResponse>("/v1/support/tickets", {
        method: "POST",
        credentials: "include",
        body: JSON.stringify({
          name: data.get("name"),
          email: data.get("email"),
          subject: data.get("subject"),
          message: data.get("message"),
        }),
      });
      form.reset();
      if (response.emailSent) {
        toast.success(`Support request received. Reference: ${response.ticketId}`);
      } else {
        toast.warning(
          `${response.emailWarning ?? "Request saved, but email notification is not set up yet."} Reference: ${response.ticketId}`,
        );
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not submit your support request.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={submitTicket} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div>
        <label htmlFor="contact-name" className="mb-1.5 block text-sm font-semibold text-slate-800">
          Name
        </label>
        <input id="contact-name" name="name" required maxLength={100} autoComplete="name" className="w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100" />
      </div>
      <div>
        <label htmlFor="contact-email" className="mb-1.5 block text-sm font-semibold text-slate-800">
          Email
        </label>
        <input id="contact-email" name="email" type="email" required maxLength={254} autoComplete="email" className="w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100" />
      </div>
      <div>
        <label htmlFor="contact-subject" className="mb-1.5 block text-sm font-semibold text-slate-800">
          Subject
        </label>
        <input id="contact-subject" name="subject" required maxLength={120} className="w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100" />
      </div>
      <div>
        <label htmlFor="contact-message" className="mb-1.5 block text-sm font-semibold text-slate-800">
          Message
        </label>
        <textarea id="contact-message" name="message" required maxLength={4000} rows={6} className="w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100" />
      </div>
      <button type="submit" disabled={submitting} className="rounded-lg bg-teal-700 px-5 py-3 font-semibold text-white hover:bg-teal-800 disabled:opacity-60">
        {submitting ? "Submitting…" : "Submit support ticket"}
      </button>
    </form>
  );
}
