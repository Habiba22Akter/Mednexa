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
      <div className="mx-auto grid max-w-7xl gap-8 px-5 py-10 sm:px-8 md:grid-cols-[1fr_auto] md:items-center">
        <div>
          <Link href="/" className="inline-flex items-center gap-2 font-bold text-teal-700">
            <HeartPulse aria-hidden="true" size={20} />
            Mednexa
          </Link>
          <p className="mt-3 max-w-xl text-sm leading-6 text-slate-500">
            Mednexa supports access to healthcare services. Website information
            is not a substitute for professional medical advice or emergency care.
          </p>
        </div>
        <nav aria-label="Footer navigation" className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
          <Link className="text-slate-600 hover:text-teal-700" href="/doctors">
            Specialists
          </Link>
          <Link className="text-slate-600 hover:text-teal-700" href="/clinics-departments">
            Departments
          </Link>
          <Link className="text-slate-600 hover:text-teal-700" href="/how-it-works">
            How It Works
          </Link>
          <Link className="text-slate-600 hover:text-teal-700" href="/ai-health-assistant">
            AI Assistant
          </Link>
        </nav>
        <p className="text-xs text-slate-500 md:col-span-2">
          © {copyrightYear} Mednexa. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
