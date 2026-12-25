import { CalendarCheck, Search, ShieldCheck } from "lucide-react";

const highlights = [
  { title: "Find a specialist", text: "Search by specialty, location, and consultation fee.", icon: Search },
  { title: "Plan appointments", text: "Review available times and keep your bookings organized.", icon: CalendarCheck },
  { title: "Manage with confidence", text: "Check appointment and payment information from your account.", icon: ShieldCheck },
];

export default function TestimonialSlider() {
  return (
    <section className="rounded-3xl border border-teal-100 bg-white p-7 shadow-sm sm:p-9" aria-labelledby="care-highlights-heading">
      <p className="text-sm font-bold uppercase tracking-[0.16em] text-teal-700">Mednexa care tools</p>
      <h2 id="care-highlights-heading" className="mt-2 text-2xl font-bold text-slate-950">Support for your care journey</h2>
      <div className="mt-6 space-y-5">
        {highlights.map(({ title, text, icon: Icon }) => (
          <div key={title} className="flex gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700"><Icon aria-hidden="true" size={19} /></span>
            <div><h3 className="font-semibold text-slate-900">{title}</h3><p className="mt-1 text-sm leading-6 text-slate-600">{text}</p></div>
          </div>
        ))}
      </div>
    </section>
  );
}
