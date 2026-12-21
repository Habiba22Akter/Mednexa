import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Bot, ShieldCheck, Stethoscope } from "lucide-react";
import SiteFooter from "@/components/layout/SiteFooter";
import SiteHeader from "@/components/layout/SiteHeader";

export const metadata: Metadata = {
  title: "AI Health Assistant",
  description: "Learn about the planned Mednexa AI health assistant.",
};

export default function AiHealthAssistantPage() {
  return (
    <main className="min-h-screen bg-slate-50">
      <SiteHeader />
      <section className="mx-auto max-w-5xl px-5 py-12 sm:px-8 md:py-16">
        <div className="rounded-3xl border border-teal-100 bg-gradient-to-br from-teal-50 via-white to-cyan-50 p-7 sm:p-10 md:p-14">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-700 text-white">
            <Bot aria-hidden="true" size={28} />
          </span>
          <p className="mt-7 text-sm font-bold uppercase tracking-[0.16em] text-teal-700">
            Planned feature
          </p>
          <h1 className="mt-3 text-4xl font-bold tracking-tight text-slate-950">
            AI Health Assistant
          </h1>
          <p className="mt-5 max-w-3xl text-lg leading-8 text-slate-600">
            Mednexa plans to provide an AI-powered guide that can help people
            explore general health information and find the right care pathway.
            This assistant is not available in the current version.
          </p>
          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <ShieldCheck aria-hidden="true" className="text-teal-700" size={23} />
              <h2 className="mt-3 font-bold text-slate-900">Designed with safety in mind</h2>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                Any future assistant should provide general guidance, respect
                privacy, and direct people to qualified clinicians when needed.
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <Stethoscope aria-hidden="true" className="text-teal-700" size={23} />
              <h2 className="mt-3 font-bold text-slate-900">Clinicians remain essential</h2>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                AI cannot diagnose, treat, or replace advice from a qualified
                healthcare professional.
              </p>
            </div>
          </div>
          <p className="mt-7 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900">
            If you may be experiencing a medical emergency, contact your local
            emergency services immediately. Do not rely on an AI tool for emergency care.
          </p>
          <Link
            href="/doctors"
            className="mt-8 inline-flex items-center gap-2 rounded-lg bg-teal-700 px-5 py-3 font-semibold text-white transition hover:bg-teal-800"
          >
            Find a specialist <ArrowRight aria-hidden="true" size={17} />
          </Link>
        </div>
      </section>
      <SiteFooter />
    </main>
  );
}
