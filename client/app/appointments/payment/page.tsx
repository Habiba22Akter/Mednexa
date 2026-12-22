import { Suspense } from "react";
import type { Metadata } from "next";
import PaymentReturn from "@/components/appointments/PaymentReturn";

export const metadata: Metadata = {
  title: "Payment status",
  description: "Check appointment payment status.",
};

export default function AppointmentPaymentPage() {
  return (
    <main className="bg-slate-50">
      <section className="mx-auto max-w-2xl px-5 py-16 sm:px-8">
        <Suspense fallback={<p className="rounded-2xl bg-white p-8 text-center text-slate-600">Checking payment…</p>}>
          <PaymentReturn />
        </Suspense>
      </section>
    </main>
  );
}
