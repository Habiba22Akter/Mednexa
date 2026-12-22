import { Suspense } from "react";
import type { Metadata } from "next";
import BookingFlow from "@/components/appointments/BookingFlow";

export const metadata: Metadata = {
  title: "Book a Consultation",
  description: "Choose an available consultation time.",
};

export default function BookAppointmentPage() {
  return (
    <main className="bg-slate-50">
      <section className="mx-auto max-w-6xl px-5 py-12 sm:px-8 md:py-16">
        <p className="text-sm font-bold uppercase tracking-[0.16em] text-teal-700">Appointment booking</p>
        <h1 className="mt-3 text-4xl font-bold tracking-tight text-slate-950">Choose a time</h1>
        <div className="mt-8">
          <Suspense fallback={<p className="rounded-2xl bg-white p-8 text-center text-slate-600">Loading booking…</p>}>
            <BookingFlow />
          </Suspense>
        </div>
      </section>
    </main>
  );
}
