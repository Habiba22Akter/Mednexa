import type { Metadata } from "next";
import SavedSpecialists from "@/components/doctors/SavedSpecialists";

export const metadata: Metadata = {
  title: "Saved Specialists",
  description: "Your saved Mednexa specialists.",
};

export default function SavedSpecialistsPage() {
  return (
    <main className="min-h-[60vh] bg-slate-50">
      <section className="mx-auto max-w-6xl px-5 py-12 sm:px-8 md:py-16">
        <p className="text-sm font-bold uppercase tracking-[0.16em] text-teal-700">Your care shortlist</p>
        <h1 className="mt-3 text-4xl font-bold tracking-tight text-slate-950">Saved specialists</h1>
        <p className="mt-3 text-slate-600">Keep preferred specialists here for quick access to their booking page.</p>
        <div className="mt-8"><SavedSpecialists /></div>
      </section>
    </main>
  );
}
