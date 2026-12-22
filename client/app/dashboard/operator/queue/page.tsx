import type { Metadata } from "next";
import OperatorQueue from "@/components/operator/OperatorQueue";

export const metadata: Metadata = {
  title: "Schedule Queue",
  description: "Review patient appointments and manage consultation progress.",
};

export default function OperatorQueuePage() {
  return (
    <main className="bg-slate-50">
      <section className="mx-auto max-w-7xl px-5 py-12 sm:px-8 md:py-16">
        <p className="text-sm font-bold uppercase tracking-[0.16em] text-teal-700">Specialist workspace</p>
        <h1 className="mt-3 text-4xl font-bold tracking-tight text-slate-950">Schedule Queue</h1>
        <p className="mt-3 text-slate-600">Review booked appointments, update consultation progress, and manage patient records.</p>
        <div className="mt-8"><OperatorQueue /></div>
      </section>
    </main>
  );
}
