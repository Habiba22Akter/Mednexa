import { Suspense } from "react";
import PaymentReturn from "@/components/appointments/PaymentReturn";

export default function PaymentCancelPage() {
  return <main className="bg-slate-50"><section className="mx-auto max-w-2xl px-5 py-16 sm:px-8"><Suspense fallback={<p className="rounded-2xl bg-white p-8 text-center text-slate-600">Loading payment result…</p>}><PaymentReturn result="cancel" /></Suspense></section></main>;
}
