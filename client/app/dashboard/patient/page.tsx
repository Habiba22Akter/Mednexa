import type { Metadata } from "next";
import PatientDashboard from "@/components/appointments/PatientDashboard";

export const metadata: Metadata = {
  title: "Patient Dashboard",
  description: "Manage your appointments and review payment history.",
};

export default function PatientDashboardPage() {
  return (
    <main className="bg-slate-50">
      <section className="mx-auto max-w-6xl px-5 py-12 sm:px-8 md:py-16">
        <p className="text-sm font-bold uppercase tracking-[0.16em] text-teal-700">
          Your care, in one place
        </p>
        <h1 className="mt-3 text-4xl font-bold tracking-tight text-slate-950">
          Patient Dashboard
        </h1>
        <p className="mt-3 text-slate-600">
          Track appointments, manage pending bookings, and review your payments.
        </p>
        <div className="mt-8">
          <PatientDashboard />
        </div>
      </section>
    </main>
  );
}
