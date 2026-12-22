"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { apiRequest } from "@/lib/api";

interface AppointmentItem {
  id: string;
  doctorName: string;
  startsAt: string | null;
  status:
    | "pending_payment"
    | "confirmed"
    | "in_person_unpaid"
    | "in_person_paid"
    | "cancelled"
    | "payment_failed";
  amount: number;
  currency: string;
}

const statusLabels: Record<AppointmentItem["status"], string> = {
  pending_payment: "Awaiting payment",
  confirmed: "Confirmed",
  in_person_unpaid: "Pay at clinic",
  in_person_paid: "Paid at clinic",
  cancelled: "Cancelled",
  payment_failed: "Payment failed",
};

function formatDhakaTime(value: string | null) {
  if (!value) return "Time unavailable";
  return new Intl.DateTimeFormat("en-BD", {
    timeZone: "Asia/Dhaka",
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export default function MyAppointments() {
  const router = useRouter();
  const [items, setItems] = useState<AppointmentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    apiRequest<{ success: boolean; data: AppointmentItem[] }>("/v1/appointments/mine", {
      credentials: "include",
    })
      .then((response) => {
        if (active) setItems(response.data);
      })
      .catch((reason: unknown) => {
        if (!active) return;
        if (reason instanceof Error && reason.message.toLowerCase().includes("authentication")) {
          router.replace("/login?redirect=/appointments");
          return;
        }
        setError(reason instanceof Error ? reason.message : "Could not load appointments.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [router]);

  if (loading) return <p className="rounded-xl bg-white p-8 text-center text-slate-600">Loading appointments…</p>;
  if (error) return <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-5 text-red-800">{error}</p>;
  if (items.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
        <p className="text-slate-700">You do not have any appointments yet.</p>
        <Link href="/doctors" className="mt-4 inline-block font-semibold text-teal-700 hover:text-teal-800">
          Find a specialist
        </Link>
      </div>
    );
  }

  return (
    <div className="grid gap-4">
      {items.map((item) => (
        <article key={item.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-bold text-slate-900">{item.doctorName}</h2>
              <p className="mt-1 text-sm text-slate-600">{formatDhakaTime(item.startsAt)}</p>
            </div>
            <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800">
              {statusLabels[item.status]}
            </span>
          </div>
          <p className="mt-4 text-sm font-semibold text-slate-800">
            {new Intl.NumberFormat("en", { style: "currency", currency: item.currency.toUpperCase() }).format(item.amount / 100)}
          </p>
        </article>
      ))}
    </div>
  );
}
