import type { Metadata } from "next";
import MyAppointments from "@/components/appointments/MyAppointments";

export const metadata: Metadata = {
  title: "My Appointments",
  description: "View your Mednexa appointment requests and payment status.",
};

export default function AppointmentsPage() {
  return (
    <main className="bg-slate-50">
      <section className="mx-auto max-w-5xl px-5 py-12 sm:px-8 md:py-16">
        <h1 className="text-4xl font-bold tracking-tight text-slate-950">My Appointments</h1>
        <p className="mt-3 text-slate-600">Your appointment and payment status.</p>
        <div className="mt-8"><MyAppointments /></div>
      </section>
    </main>
  );
}
