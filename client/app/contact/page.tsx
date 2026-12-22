import type { Metadata } from "next";
import { Mail, MapPinned, Phone } from "lucide-react";
import ContactForm from "@/components/contact/ContactForm";

export const metadata: Metadata = {
  title: "Contact",
  description: "Contact the Mednexa demo support team or submit a support ticket.",
};

export default function ContactPage() {
  return (
    <main className="bg-slate-50">
      <section className="mx-auto max-w-7xl px-5 py-12 sm:px-8 md:py-16">
        <p className="text-sm font-bold uppercase tracking-[0.16em] text-teal-700">We can help</p>
        <h1 className="mt-3 text-4xl font-bold tracking-tight text-slate-950">Contact Mednexa</h1>
        <p className="mt-4 max-w-2xl leading-7 text-slate-600">
          Submit a support ticket. This is a personal-project demo, not a medical provider or emergency service.
        </p>

        <div className="mt-9 grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
          <ContactForm />
          <div className="space-y-5">
            <section className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
              <h2 className="font-bold text-amber-950">Emergency care</h2>
              <p className="mt-2 text-sm leading-6 text-amber-900">
                Mednexa has no emergency hotline. If someone may be in immediate danger, contact your local emergency services.
              </p>
            </section>
            <section className="rounded-2xl border border-slate-200 bg-white p-5">
              <h2 className="font-bold text-slate-900">Demo contact channels</h2>
              <p className="mt-3 flex items-start gap-3 text-sm leading-6 text-slate-600">
                <Mail aria-hidden="true" size={18} className="mt-0.5 shrink-0 text-teal-700" />
                <span>support@example.com <span className="block text-xs text-slate-500">Reserved example address; configure SMTP to receive tickets.</span></span>
              </p>
              <p className="mt-3 flex items-start gap-3 text-sm leading-6 text-slate-600">
                <Phone aria-hidden="true" size={18} className="mt-0.5 shrink-0 text-teal-700" />
                <span>Phone support <span className="block text-xs text-slate-500">Demo-only placeholder; no calls are connected.</span></span>
              </p>
            </section>
            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
              <div className="flex items-center gap-2 p-4">
                <MapPinned aria-hidden="true" size={18} className="text-teal-700" />
                <h2 className="font-semibold text-slate-900">Illustrative map only</h2>
              </div>
              <iframe
                title="Illustrative map centered on Dhaka; not a Mednexa clinic location"
                src="https://www.openstreetmap.org/export/embed.html?bbox=90.3500%2C23.7500%2C90.4700%2C23.8700&layer=mapnik&marker=23.8103%2C90.4125"
                className="h-64 w-full border-0"
                loading="lazy"
                referrerPolicy="no-referrer"
              />
              <p className="p-3 text-xs text-slate-500">
                Sample map center only. No clinic address or partner location is represented.
              </p>
            </section>
            <p className="text-xs leading-5 text-slate-500">
              Do not send sensitive medical information through this demo support form.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
