import Link from "next/link";
import { cacheLife } from "next/cache";
import { HeartPulse } from "lucide-react";

async function getCopyrightYear() {
  "use cache";
  cacheLife("max");
  return new Date().getFullYear();
}

export default async function SiteFooter() {
  const copyrightYear = await getCopyrightYear();

  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto grid max-w-7xl gap-8 px-5 py-10 sm:px-8 md:grid-cols-[1.4fr_1fr_auto] md:items-start">
        <div>
          <Link href="/" className="inline-flex items-center gap-2 font-bold text-teal-700">
            <HeartPulse aria-hidden="true" size={20} />
            Mednexa
          </Link>
          <p className="mt-3 max-w-lg text-sm leading-6 text-slate-500">
            Mednexa supports access to healthcare services. Website information
            is not a substitute for professional medical advice or emergency care.
          </p>
        </div>
        <div>
          <h2 className="text-sm font-semibold text-slate-900">Quick links</h2>
          <nav aria-label="Footer navigation" className="mt-3 flex flex-col items-start gap-2 text-sm">
            <Link className="text-slate-600 hover:text-teal-700" href="/">
              Home
            </Link>
            <Link className="text-slate-600 hover:text-teal-700" href="/doctors">
              Find Specialists
            </Link>
            <Link className="text-slate-600 hover:text-teal-700" href="/clinics-departments">
              Clinics &amp; Departments
            </Link>
            <Link className="text-slate-600 hover:text-teal-700" href="/how-it-works">
              How It Works
            </Link>
            <Link className="text-slate-600 hover:text-teal-700" href="/about">
              About Us
            </Link>
            <Link className="text-slate-600 hover:text-teal-700" href="/contact">
              Contact
            </Link>
            <Link className="text-slate-600 hover:text-teal-700" href="/ai-health-assistant">
              AI Health Assistant
            </Link>
          </nav>
        </div>
        <div>
          <h2 className="text-sm font-semibold text-slate-900">Social networks</h2>
          <nav aria-label="Social networks" className="mt-3 flex items-center gap-3">
            <a
              href="https://x.com/"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="X"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 text-slate-700 transition hover:border-teal-600 hover:bg-teal-50 hover:text-teal-800"
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" className="h-[18px] w-[18px] fill-current">
                <path d="M18.9 1.15h3.68l-8.04 9.19L24 23.17h-7.4l-5.8-7.58-6.64 7.58H.47l8.6-9.83L0 1.15h7.59l5.24 6.93zm-1.29 19.43h2.04L6.49 3.27H4.3z" />
              </svg>
            </a>
            <a
              href="https://www.instagram.com/"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Instagram"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 text-slate-700 transition hover:border-teal-600 hover:bg-teal-50 hover:text-teal-800"
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" className="h-[18px] w-[18px] fill-none stroke-current" strokeWidth="1.8">
                <rect x="3" y="3" width="18" height="18" rx="5" />
                <circle cx="12" cy="12" r="4" />
                <circle cx="17.5" cy="6.5" r="1" className="fill-current stroke-none" />
              </svg>
            </a>
            <a
              href="https://www.facebook.com/"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Facebook"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 text-slate-700 transition hover:border-teal-600 hover:bg-teal-50 hover:text-teal-800"
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" className="h-[18px] w-[18px] fill-current">
                <path d="M13.5 21v-8h2.7l.4-3h-3.1V8.1c0-.9.3-1.6 1.6-1.6h1.7V3.8c-.3 0-1.4-.1-2.7-.1-2.7 0-4.5 1.6-4.5 4.7V10H6.7v3h2.9v8z" />
              </svg>
            </a>
            <a
              href="https://www.linkedin.com/"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="LinkedIn"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 text-slate-700 transition hover:border-teal-600 hover:bg-teal-50 hover:text-teal-800"
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" className="h-[18px] w-[18px] fill-current">
                <path d="M5.2 3.5a2.2 2.2 0 1 0 0 4.4 2.2 2.2 0 0 0 0-4.4M3.3 9.5h3.8V21H3.3zm6.2 0h3.6v1.6h.1c.5-.9 1.7-2 3.6-2 3.8 0 4.5 2.5 4.5 5.7V21h-3.8v-5.5c0-1.3 0-3-1.9-3s-2.2 1.4-2.2 2.9V21H9.5z" />
              </svg>
            </a>
          </nav>
        </div>
        <p className="border-t border-slate-100 pt-5 text-xs text-slate-500 md:col-span-3">
          © {copyrightYear} Mednexa. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
