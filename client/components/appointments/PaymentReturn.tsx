"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { apiRequest } from "@/lib/api";

type PaymentState = "checking" | "confirmed" | "pending_payment" | "cancelled" | "payment_failed" | "error";

const statusText: Record<Exclude<PaymentState, "checking" | "error">, string> = {
  confirmed: "Payment confirmed and appointment booked.",
  pending_payment: "Payment is being verified. This page will update shortly.",
  cancelled: "The payment session expired. The appointment was not confirmed.",
  payment_failed: "Payment could not be completed. The appointment was not confirmed.",
};

export default function PaymentReturn({ result = "success" }: { result?: "success" | "fail" | "cancel" }) {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get("session_id") ?? "";
  const [status, setStatus] = useState<PaymentState>(result === "cancel" ? "cancelled" : result === "fail" ? "payment_failed" : "checking");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let attempt = 0;

    async function checkStatus() {
      if (result !== "success") return;
      if (!sessionId) {
        setStatus("error");
        setError("Stripe did not return a payment session ID.");
        return;
      }

      try {
        const response = await apiRequest<{ data: { status: PaymentState } }>(
          `/v1/appointments/payment/${encodeURIComponent(sessionId)}`,
          { credentials: "include" },
        );
        if (!active) return;
        setStatus(response.data.status);
        if (response.data.status === "pending_payment" && attempt < 8) {
          attempt += 1;
          timer = setTimeout(checkStatus, 2000);
        }
      } catch (reason) {
        if (!active) return;
        setStatus("error");
        setError(reason instanceof Error ? reason.message : "Could not check payment status.");
      }
    }

    void checkStatus();
    return () => {
      active = false;
      if (timer) clearTimeout(timer);
    };
  }, [sessionId, result]);

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
      <h2 className="text-2xl font-bold text-slate-950">
        {status === "checking" ? "Checking payment…" : "Payment update"}
      </h2>
      {status === "error" ? (
        <p role="alert" className="mt-4 text-sm text-red-700">{error}</p>
      ) : status !== "checking" ? (
        <p className="mt-4 leading-7 text-slate-600">{statusText[status]}</p>
      ) : (
        <p className="mt-4 leading-7 text-slate-600">Waiting for the secure payment confirmation.</p>
      )}
      <Link href="/appointments" className="mt-6 inline-block rounded-lg bg-teal-700 px-5 py-3 font-semibold text-white hover:bg-teal-800">
        View my appointments
      </Link>
    </section>
  );
}
