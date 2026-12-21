import Link from "next/link";
import { cacheLife } from "next/cache";
import { HeartPulse } from "lucide-react";
import BackendStatus from "@/components/common/BackendStatus";

async function getCopyrightYear() {
  "use cache";
  cacheLife("max");
  return new Date().getFullYear();
}

export default async function HomePage() {
  const copyrightYear = await getCopyrightYear();

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <nav className="flex items-center justify-between border-b border-slate-200 bg-white px-6 py-5 md:px-12">
        <Link
          href="/"
          className="flex items-center gap-3 text-2xl font-bold text-teal-700"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-700 text-white">
            <HeartPulse aria-hidden="true" size={22} strokeWidth={2.25} />
          </span>
          Mednexa
        </Link>

        <div className="flex items-center gap-5">
          <Link
            href="/"
            className="text-sm font-medium text-slate-600 hover:text-teal-700"
          >
            Home
          </Link>

          <Link
            href="/doctors"
            className="text-sm font-medium text-slate-600 hover:text-teal-700"
          >
            Find Specialists
          </Link>

          <Link
            href="/login"
            className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800"
          >
            Login
          </Link>
        </div>
      </nav>

      <section className="mx-auto flex max-w-6xl flex-col items-center px-6 py-24 text-center">
        <span className="mb-5 rounded-full bg-teal-100 px-4 py-2 text-sm font-semibold text-teal-800">
          Your Healthcare, Simplified
        </span>

        <h1 className="max-w-3xl text-4xl font-bold leading-tight md:text-6xl">
          Smarter Healthcare.
          <span className="text-teal-700"> Closer Care.</span>
        </h1>

        <p className="mt-6 max-w-2xl text-base leading-7 text-slate-600 md:text-lg">
          Connect with trusted specialists, book appointments, and manage your
          healthcare journey through one convenient platform.
        </p>

        <div className="mt-9 flex flex-wrap justify-center gap-4">
          <Link
            href="/doctors"
            className="rounded-lg bg-teal-700 px-6 py-3 font-semibold text-white transition hover:bg-teal-800"
          >
            Find a Specialist
          </Link>

          <Link
            href="/about"
            className="rounded-lg border border-slate-300 bg-white px-6 py-3 font-semibold text-slate-700 transition hover:border-teal-700 hover:text-teal-700"
          >
            Learn More
          </Link>
        </div>

        <div className="mt-16 w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-3 text-lg font-semibold">
            Backend Connection
          </h2>
          <BackendStatus />
        </div>
      </section>

      <footer className="border-t border-slate-200 bg-white px-6 py-6 text-center text-sm text-slate-500">
        © {copyrightYear} Mednexa. All rights reserved.
      </footer>
    </main>
  );
}