import Link from "next/link";
import { HeartPulse } from "lucide-react";
import AuthActions from "@/components/auth/AuthActions";
import ThemeToggle from "@/components/layout/ThemeToggle";

const navigation = [
  { label: "Home", href: "/" },
  { label: "Find Specialists", href: "/doctors" },
  { label: "Clinics & Departments", href: "/clinics-departments" },
  { label: "How It Works", href: "/how-it-works" },
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" },
  { label: "AI Health Assistant", href: "/ai-health-assistant" },
];

export default function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white shadow-sm">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-4 px-5 py-4 sm:px-8">
        <Link
          href="/"
          className="flex shrink-0 items-center gap-3 text-2xl font-bold text-teal-700"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-700 text-white">
            <HeartPulse aria-hidden="true" size={22} strokeWidth={2.25} />
          </span>
          Mednexa
        </Link>

        <nav
          aria-label="Main navigation"
          className="order-3 flex basis-full flex-wrap items-center gap-x-5 gap-y-2 xl:order-none xl:basis-auto xl:flex-1 xl:justify-center"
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
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <ThemeToggle />
          <AuthActions />
        </div>
      </div>
    </header>
  );
}
