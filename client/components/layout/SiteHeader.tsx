import Link from "next/link";
import { HeartPulse } from "lucide-react";

const navigation = [
  { label: "Home", href: "/" },
  { label: "Find Specialists", href: "/doctors" },
  { label: "Clinics & Departments", href: "/clinics-departments" },
  { label: "How It Works", href: "/how-it-works" },
  { label: "AI Health Assistant", href: "/ai-health-assistant" },
];

export default function SiteHeader() {
  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-5 py-4 sm:px-8 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center justify-between gap-5">
          <Link
            href="/"
            className="flex shrink-0 items-center gap-3 text-2xl font-bold text-teal-700"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-700 text-white">
              <HeartPulse aria-hidden="true" size={22} strokeWidth={2.25} />
            </span>
            Mednexa
          </Link>
          <Link
            href="/login"
            className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-teal-800 md:hidden"
          >
            Login
          </Link>
        </div>

        <nav
          aria-label="Main navigation"
          className="flex flex-wrap items-center gap-x-5 gap-y-2 md:justify-end"
        >
          {navigation.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="text-sm font-medium text-slate-600 transition hover:text-teal-700"
            >
              {item.label}
            </Link>
          ))}
          <Link
            href="/login"
            className="hidden rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-teal-800 md:inline-flex"
          >
            Login
          </Link>
        </nav>
      </div>
    </header>
  );
}
