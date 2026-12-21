import type { Metadata } from "next";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  Baby,
  Bone,
  Brain,
  HeartPulse,
  Stethoscope,
} from "lucide-react";
import SiteFooter from "@/components/layout/SiteFooter";
import SiteHeader from "@/components/layout/SiteHeader";

export const metadata: Metadata = {
  title: "Clinics & Departments",
  description: "Explore medical departments available on Mednexa.",
};

const departments = [
  {
    name: "Cardiology",
    description: "Care related to the heart and circulatory system.",
    icon: HeartPulse,
  },
  {
    name: "Neurology",
    description: "Care for conditions involving the brain and nervous system.",
    icon: Brain,
  },
  {
    name: "Pediatrics",
    description: "Healthcare services focused on infants, children, and adolescents.",
    icon: Baby,
  },
  {
    name: "Dermatology",
    description: "Care for skin, hair, and nail concerns.",
    icon: Activity,
  },
  {
    name: "Orthopedics",
    description: "Care for bones, joints, muscles, and movement.",
    icon: Bone,
  },
  {
    name: "General Medicine",
    description: "General health consultations and care coordination.",
    icon: Stethoscope,
  },
];

export default function ClinicsDepartmentsPage() {
  return (
    <main className="min-h-screen bg-slate-50">
      <SiteHeader />
      <section className="mx-auto max-w-7xl px-5 py-12 sm:px-8 md:py-16">
        <p className="text-sm font-bold uppercase tracking-[0.16em] text-teal-700">
          Explore care
        </p>
        <h1 className="mt-3 text-4xl font-bold tracking-tight text-slate-950">
          Clinics &amp; Departments
        </h1>
        <p className="mt-4 max-w-2xl leading-7 text-slate-600">
          Browse the specialties planned for Mednexa and look for doctors in a
          department. Clinic listings will be added when provider data is available.
        </p>
        <div className="mt-9 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {departments.map(({ name, description, icon: Icon }) => (
            <article
              key={name}
              className="flex min-h-56 flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
            >
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                <Icon aria-hidden="true" size={24} />
              </span>
              <h2 className="mt-4 text-xl font-bold text-slate-900">{name}</h2>
              <p className="mt-2 flex-1 text-sm leading-6 text-slate-600">{description}</p>
              <Link
                href={`/doctors?department=${encodeURIComponent(name)}`}
                className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-teal-700 hover:text-teal-800"
              >
                Find specialists <ArrowRight aria-hidden="true" size={16} />
              </Link>
            </article>
          ))}
        </div>
      </section>
      <SiteFooter />
    </main>
  );
}
