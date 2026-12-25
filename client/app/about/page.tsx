import type { Metadata } from "next";
import { HeartPulse, ShieldCheck, UsersRound } from "lucide-react";

export const metadata: Metadata = {
  title: "About Us",
  description: "Learn about Mednexa and its healthcare discovery platform.",
};

const platformNotes = [
  {
    title: "Healthcare advisory team",
    description: "Explore specialist profiles and appointment options in one place.",
    icon: UsersRound,
  },
  {
    title: "Partner medical centers",
    description: "Review available clinic and location information on specialist profiles.",
    icon: HeartPulse,
  },
  {
    title: "Clinical standards",
    description: "Use Mednexa to discover care options and organize appointment details.",
    icon: ShieldCheck,
  },
];

export default function AboutPage() {
  return (
    <main className="bg-slate-50">
      <section className="mx-auto max-w-7xl px-5 py-12 sm:px-8 md:py-16">
        <p className="text-sm font-bold uppercase tracking-[0.16em] text-teal-700">About the platform</p>
        <h1 className="mt-3 max-w-3xl text-4xl font-bold tracking-tight text-slate-950 sm:text-5xl">
          A clearer way to explore care
        </h1>
        <p className="mt-5 max-w-3xl text-lg leading-8 text-slate-600">
          Mednexa helps people search for specialists, compare profile details, and organize
          appointments online.
        </p>
        <div className="mt-9 grid gap-5 md:grid-cols-2">
          <article className="rounded-2xl border border-teal-100 bg-white p-6 shadow-sm">
            <h2 className="text-xl font-bold text-slate-900">Our mission</h2>
            <p className="mt-3 leading-7 text-slate-600">
              Make specialist discovery and appointment planning easier to understand through a
              simple, accessible digital experience.
            </p>
          </article>
          <article className="rounded-2xl border border-teal-100 bg-white p-6 shadow-sm">
            <h2 className="text-xl font-bold text-slate-900">Our vision</h2>
            <p className="mt-3 leading-7 text-slate-600">
              Make it easier for patients to connect with providers and manage their care journey.
            </p>
          </article>
        </div>
        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {platformNotes.map(({ title, description, icon: Icon }) => (
            <article key={title} className="rounded-2xl border border-slate-200 bg-white p-6">
              <Icon aria-hidden="true" className="text-teal-700" size={24} />
              <h2 className="mt-4 font-bold text-slate-900">{title}</h2>
              <p className="mt-2 text-sm leading-6 text-slate-600">{description}</p>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
