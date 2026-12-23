import Link from "next/link";
import {
  Activity,
  ArrowRight,
  Baby,
  Brain,
  Bone,
  HeartPulse,
  Stethoscope,
} from "lucide-react";
import BackendStatus from "@/components/common/BackendStatus";
import FeaturedDoctors from "@/components/home/FeaturedDoctors";
import HeroSearch from "@/components/home/HeroSearch";
import TestimonialSlider from "@/components/home/TestimonialSlider";

const specialties = [
  { name: "Cardiology", detail: "Heart and cardiovascular care", icon: HeartPulse },
  { name: "Neurology", detail: "Brain and nervous system care", icon: Brain },
  { name: "Pediatrics", detail: "Healthcare for children", icon: Baby },
  { name: "Dermatology", detail: "Care for skin, hair, and nails", icon: Activity },
  { name: "Orthopedics", detail: "Bone, joint, and muscle care", icon: Bone },
  { name: "General Medicine", detail: "General health consultations", icon: Stethoscope },
];

export default function HomePage() {
  return (
    <main className="bg-slate-50 text-slate-900">
      <section className="theme-hero relative overflow-hidden bg-gradient-to-br from-teal-50 via-white to-cyan-50">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 py-20 sm:px-8 md:grid-cols-[1.15fr_0.85fr] md:py-28">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-teal-100 bg-white px-4 py-2 text-sm font-semibold text-teal-800">
              <HeartPulse aria-hidden="true" size={17} />
              Your healthcare, simplified
            </span>
            <h1 className="mt-6 max-w-3xl text-4xl font-bold leading-tight tracking-tight text-slate-950 sm:text-5xl md:text-6xl">
              Smarter healthcare.
              <span className="block text-teal-700">Closer care.</span>
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-600">
              Find a specialist, explore care options, and take the next step
              toward a more organized healthcare journey.
            </p>
            <HeroSearch />
            <div className="mt-4 flex flex-wrap gap-3">
              <Link
                href="/how-it-works"
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-3 font-semibold text-slate-700 transition hover:border-teal-600 hover:text-teal-700"
              >
                How care works
                <ArrowRight aria-hidden="true" size={17} />
              </Link>
              <Link
                href="/about"
                className="inline-flex items-center gap-2 rounded-lg px-4 py-3 font-semibold text-teal-800 hover:bg-teal-50"
              >
                About Mednexa
              </Link>
            </div>
          </div>

          <div className="rounded-3xl border border-teal-100 bg-white p-7 shadow-xl shadow-teal-900/5 sm:p-9">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-100 text-teal-800">
              <Stethoscope aria-hidden="true" size={25} />
            </div>
            <h2 className="mt-5 text-2xl font-bold">Care that starts with a clear next step</h2>
            <p className="mt-3 leading-7 text-slate-600">
              Browse specialties and discover the services planned for the
              Mednexa platform.
            </p>
            <Link
              href="/clinics-departments"
              className="mt-6 inline-flex items-center gap-2 font-semibold text-teal-700 hover:text-teal-800"
            >
              Explore departments <ArrowRight aria-hidden="true" size={17} />
            </Link>
          </div>
        </div>
      </section>

      <FeaturedDoctors />

      <section className="mx-auto max-w-7xl px-5 py-16 sm:px-8 md:py-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.16em] text-teal-700">
              Explore care
            </p>
            <h2 className="mt-2 text-3xl font-bold text-slate-950">Browse by department</h2>
          </div>
          <Link
            href="/clinics-departments"
            className="inline-flex items-center gap-2 text-sm font-semibold text-teal-700 hover:text-teal-800"
          >
            All departments <ArrowRight aria-hidden="true" size={16} />
          </Link>
        </div>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {specialties.map(({ name, detail, icon: Icon }) => (
            <Link
              key={name}
              href={`/doctors?department=${encodeURIComponent(name)}`}
              className="group rounded-2xl border border-slate-200 bg-white p-5 transition hover:-translate-y-1 hover:border-teal-200 hover:shadow-lg"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-700 transition group-hover:bg-teal-700 group-hover:text-white">
                <Icon aria-hidden="true" size={22} />
              </span>
              <h3 className="mt-4 font-bold text-slate-900">{name}</h3>
              <p className="mt-1 text-sm leading-6 text-slate-600">{detail}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="border-y border-slate-200 bg-white">
        <div className="mx-auto grid max-w-7xl gap-10 px-5 py-16 sm:px-8 md:grid-cols-[0.8fr_1.2fr] md:items-center md:py-20">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.16em] text-teal-700">
              Simple steps
            </p>
            <h2 className="mt-2 text-3xl font-bold text-slate-950">How Mednexa works</h2>
            <p className="mt-4 leading-7 text-slate-600">
              The platform is designed to make it easier to find care and keep
              your appointment journey organized.
            </p>
            <Link
              href="/how-it-works"
              className="mt-6 inline-flex items-center gap-2 font-semibold text-teal-700 hover:text-teal-800"
            >
              See all steps <ArrowRight aria-hidden="true" size={17} />
            </Link>
          </div>
          <ol className="grid gap-4 sm:grid-cols-2">
            {[
              "Find Doctor",
              "Pick Slot",
              "Instant Payment",
              "Get Consultation",
            ].map((step, index) => (
              <li key={step} className="flex items-start gap-4 rounded-xl bg-slate-50 p-5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-teal-700 text-sm font-bold text-white">
                  {index + 1}
                </span>
                <span className="pt-1 font-semibold text-slate-800">{step}</span>
              </li>
            ))}
          </ol>
          <p className="mt-4 text-xs leading-5 text-slate-500 md:col-start-2">
            Demo workflow. Stripe checkout stays disabled until an eligible Stripe account and
            credentials are configured.
          </p>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-6 px-5 py-16 sm:px-8 md:grid-cols-2 md:py-20">
        <div className="rounded-3xl bg-teal-800 p-7 text-white sm:p-9">
          <p className="text-sm font-bold uppercase tracking-[0.16em] text-teal-100">
            Illustrative demo metrics
          </p>
          <h2 className="mt-2 text-2xl font-bold">A sample trust snapshot</h2>
          <p className="mt-2 text-sm leading-6 text-teal-50">
            Fictional values for this personal project demo, not Mednexa operating results.
          </p>
          <div className="mt-7 grid grid-cols-2 gap-4">
            <div className="rounded-2xl bg-white/10 p-5">
              <p className="text-3xl font-bold">10,000+</p>
              <p className="mt-1 text-sm text-teal-50">Demo consultations</p>
            </div>
            <div className="rounded-2xl bg-white/10 p-5">
              <p className="text-3xl font-bold">98.4%</p>
              <p className="mt-1 text-sm text-teal-50">Sample satisfaction</p>
            </div>
          </div>
        </div>
        <TestimonialSlider />
      </section>

      <section className="mx-auto grid max-w-7xl gap-6 px-5 py-16 sm:px-8 md:grid-cols-2 md:py-20">
        <div className="rounded-2xl bg-slate-900 p-7 text-white sm:p-9">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 text-teal-200">
            <Brain aria-hidden="true" size={23} />
          </div>
          <h2 className="mt-5 text-2xl font-bold">AI Health Assistant</h2>
          <p className="mt-3 leading-7 text-slate-300">
            Learn about the planned assistant and how it will complement—not
            replace—professional medical care.
          </p>
          <Link
            href="/ai-health-assistant"
            className="mt-5 inline-flex items-center gap-2 font-semibold text-teal-200 hover:text-white"
          >
            Learn more <ArrowRight aria-hidden="true" size={17} />
          </Link>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-7 sm:p-9">
          <h2 className="text-xl font-bold">Platform connection</h2>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            Current API availability for this local Mednexa installation.
          </p>
          <div className="mt-5 rounded-xl bg-slate-50 p-5">
            <BackendStatus />
          </div>
        </div>
      </section>
    </main>
  );
}
