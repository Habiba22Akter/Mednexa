import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  CalendarCheck,
  ClipboardList,
  CreditCard,
  Search,
} from "lucide-react";
import SiteFooter from "@/components/layout/SiteFooter";
import SiteHeader from "@/components/layout/SiteHeader";

export const metadata: Metadata = {
  title: "How It Works",
  description: "Learn how the Mednexa care discovery and appointment journey is planned to work.",
};

const steps = [
  {
    title: "Find a specialist",
    description: "Explore doctors by specialty, location, and consultation fee.",
    icon: Search,
  },
  {
    title: "Choose an appointment",
    description: "Review available consultation options and select a suitable time.",
    icon: CalendarCheck,
  },
  {
    title: "Confirm your booking",
    description: "Review appointment details and complete the booking steps.",
    icon: CreditCard,
  },
  {
    title: "Get ready for your visit",
    description: "Keep appointment details and care notes organized for your consultation.",
    icon: ClipboardList,
  },
];

export default function HowItWorksPage() {
  return (
    <main className="min-h-screen bg-slate-50">
      <SiteHeader />
      <section className="mx-auto max-w-7xl px-5 py-12 sm:px-8 md:py-16">
        <p className="text-sm font-bold uppercase tracking-[0.16em] text-teal-700">
          Your care journey
        </p>
        <h1 className="mt-3 text-4xl font-bold tracking-tight text-slate-950">
          How Mednexa works
        </h1>
        <p className="mt-4 max-w-2xl leading-7 text-slate-600">
          Mednexa is being built to make specialist discovery and appointment
          planning easier to follow.
        </p>
        <ol className="mt-10 grid gap-5 md:grid-cols-2">
          {steps.map(({ title, description, icon: Icon }, index) => (
            <li
              key={title}
              className="flex gap-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
            >
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                <Icon aria-hidden="true" size={24} />
              </span>
              <div>
                <p className="text-sm font-semibold text-teal-700">Step {index + 1}</p>
                <h2 className="mt-1 text-xl font-bold text-slate-900">{title}</h2>
                <p className="mt-2 leading-7 text-slate-600">{description}</p>
              </div>
            </li>
          ))}
        </ol>
        <Link
          href="/doctors"
          className="mt-9 inline-flex items-center gap-2 rounded-lg bg-teal-700 px-5 py-3 font-semibold text-white transition hover:bg-teal-800"
        >
          Explore specialists <ArrowRight aria-hidden="true" size={17} />
        </Link>
      </section>
      <SiteFooter />
    </main>
  );
}
