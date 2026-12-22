import type { Metadata } from "next";
import { HeartPulse, ShieldCheck, UsersRound } from "lucide-react";

export const metadata: Metadata = {
  title: "About Us",
  description: "Learn about the Mednexa healthcare discovery platform demo.",
};

const demoNotes = [
  {
    title: "Healthcare advisory team",
    description: "No real clinical advisory team is represented or implied in this personal project demo.",
    icon: UsersRound,
  },
  {
    title: "Partner medical centers",
    description: "No hospitals or clinics are listed as partners until a real partnership is confirmed.",
    icon: HeartPulse,
  },
  {
    title: "Clinical standards",
    description: "This product demo does not provide medical advice or claim clinical accreditation.",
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
          Mednexa is a personal-project demo exploring how people could search for specialists,
          compare basic profile details, and organize an appointment journey online.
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
              Build a platform that can connect patients and verified providers when real provider
              data, clinical governance, and operational workflows are in place.
            </p>
          </article>
        </div>
        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {demoNotes.map(({ title, description, icon: Icon }) => (
            <article key={title} className="rounded-2xl border border-slate-200 bg-white p-6">
              <Icon aria-hidden="true" className="text-teal-700" size={24} />
              <h2 className="mt-4 font-bold text-slate-900">{title}</h2>
              <p className="mt-2 text-sm leading-6 text-slate-600">{description}</p>
            </article>
          ))}
        </div>
        <p className="mt-8 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-950">
          Demo notice: Sample metrics, sample doctors, sample availability, and sample feedback are fictional.
          Confirmed real-world information must replace them before public use.
        </p>
      </section>
    </main>
  );
}
