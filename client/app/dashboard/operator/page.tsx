import type { Metadata } from "next";
import OperatorDashboard from "@/components/operator/OperatorDashboard";

export const metadata: Metadata = {
  title: "Specialist Dashboard",
  description: "Manage your schedule, patient queue, consultation progress, and earnings.",
};

export default function OperatorDashboardPage() {
  return (
    <main className="bg-slate-50">
      <section className="mx-auto max-w-7xl px-5 py-12 sm:px-8 md:py-16">
        <p className="text-sm font-bold uppercase tracking-[0.16em] text-teal-700">
          Specialist workspace
        </p>
        <h1 className="mt-3 text-4xl font-bold tracking-tight text-slate-950">
          Operator Dashboard
        </h1>
        <p className="mt-3 text-slate-600">
          Manage availability, appointments, and your practice metrics.
        </p>
        <div className="mt-8">
          <OperatorDashboard />
        </div>
      </section>
    </main>
  );
}
