import Link from "next/link";
import { HeartPulse } from "lucide-react";

interface AuthCardProps {
  title: string;
  description: string;
  alternateText: string;
  alternateLabel: string;
  alternateHref: string;
  children: React.ReactNode;
}

export default function AuthCard({
  title,
  description,
  alternateText,
  alternateLabel,
  alternateHref,
  children,
}: AuthCardProps) {
  return (
    <section className="mx-auto w-full max-w-lg px-5 py-12 sm:px-8 md:py-16">
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-lg shadow-slate-900/5 sm:p-9">
        <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-700 text-white">
          <HeartPulse aria-hidden="true" size={24} />
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-slate-950">{title}</h1>
        <p className="mt-2 leading-6 text-slate-600">{description}</p>
        <p className="mt-5 rounded-xl border border-teal-100 bg-teal-50 px-4 py-3 text-sm leading-6 text-teal-900">
          Google sign-in is available when the server is configured. Email and
          password forms are UI-only and do not send or store their values.
        </p>
        <div className="mt-6">{children}</div>
        <p className="mt-6 text-center text-sm text-slate-600">
          {alternateText}{" "}
          <Link
            href={alternateHref}
            className="font-semibold text-teal-700 hover:text-teal-800"
          >
            {alternateLabel}
          </Link>
        </p>
      </div>
    </section>
  );
}
