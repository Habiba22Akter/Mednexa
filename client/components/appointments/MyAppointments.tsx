"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { CreditCard, FileText, X, XCircle } from "lucide-react";
import { apiRequest } from "@/lib/api";

interface AppointmentItem {
  id: string;
  doctorId: string;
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
  mode: "online" | "in_person";
  consultationStatus: "pending" | "in_progress" | "completed";
  prescriptionText: string;
  consultationNotesText: string;
  createdAt: string;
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
  const [actionError, setActionError] = useState("");
  const [selected, setSelected] = useState<AppointmentItem | null>(null);
  const [busyId, setBusyId] = useState("");

  async function payAppointment(appointmentId: string) {
    setBusyId(appointmentId);
    setActionError("");
    try {
      const response = await apiRequest<{ data: { checkoutUrl: string } }>(
        `/v1/appointments/mine/${encodeURIComponent(appointmentId)}/pay`,
        { method: "POST", credentials: "include" },
      );
      window.location.assign(response.data.checkoutUrl);
    } catch (reason) {
      setActionError(reason instanceof Error ? reason.message : "Could not open payment checkout.");
    } finally {
      setBusyId("");
    }
  }

  async function cancelAppointment(appointmentId: string) {
    if (!window.confirm("Cancel this appointment?")) return;
    setBusyId(appointmentId);
    setActionError("");
    try {
      await apiRequest(`/v1/appointments/mine/${encodeURIComponent(appointmentId)}/cancel`, {
        method: "POST",
        credentials: "include",
      });
      setItems((current) => current.map((item) => item.id === appointmentId ? { ...item, status: "cancelled" } : item));
      setSelected((current) => current?.id === appointmentId ? { ...current, status: "cancelled" } : current);
    } catch (reason) {
      setActionError(reason instanceof Error ? reason.message : "Could not cancel this appointment.");
    } finally {
      setBusyId("");
    }
  }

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
      {actionError && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{actionError}</p>}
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
          <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
            <button type="button" onClick={() => setSelected(item)} className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">
              <FileText aria-hidden="true" size={16} /> Details
            </button>
            {item.status === "pending_payment" && <button type="button" onClick={() => void payAppointment(item.id)} disabled={busyId === item.id} className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-3 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60">
              <CreditCard aria-hidden="true" size={16} /> {busyId === item.id ? "Opening checkout…" : "Pay now"}
            </button>}
            {(item.status === "pending_payment" || item.status === "in_person_unpaid") && <button type="button" onClick={() => void cancelAppointment(item.id)} disabled={busyId === item.id} className="inline-flex items-center gap-2 rounded-lg border border-red-200 px-3 py-2 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-60">
              <XCircle aria-hidden="true" size={16} /> Cancel appointment
            </button>}
          </div>
        </article>
      ))}
      {selected && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelected(null); }}>
          <section role="dialog" aria-modal="true" aria-labelledby="my-appointment-details-title" className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div><h2 id="my-appointment-details-title" className="text-xl font-bold text-slate-950">Appointment details</h2><p className="mt-1 text-sm text-slate-600">Booking and payment information</p></div>
              <button type="button" onClick={() => setSelected(null)} aria-label="Close details" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><X aria-hidden="true" size={20} /></button>
            </div>
            <dl className="mt-5 divide-y divide-slate-100 border-y border-slate-100">
              <AppointmentDetail label="Specialist" value={selected.doctorName} />
              <AppointmentDetail label="Appointment date and time" value={formatDhakaTime(selected.startsAt)} />
              <AppointmentDetail label="Booking date" value={formatDhakaTime(selected.createdAt)} />
              <AppointmentDetail label="Consultation type" value={selected.mode === "online" ? "Online consultation" : "In-person consultation"} />
              <AppointmentDetail label="Consultation fee" value={new Intl.NumberFormat("en", { style: "currency", currency: selected.currency.toUpperCase() }).format(selected.amount / 100)} />
              <AppointmentDetail label="Appointment status" value={statusLabels[selected.status]} />
              <AppointmentDetail label="Payment status" value={selected.status === "confirmed" || selected.status === "in_person_paid" ? "Paid" : selected.status === "pending_payment" || selected.status === "in_person_unpaid" ? "Pending" : statusLabels[selected.status]} />
              <AppointmentDetail label="Consultation progress" value={selected.consultationStatus.replaceAll("_", " ").replace(/^./, (letter) => letter.toUpperCase())} />
              {selected.prescriptionText && <AppointmentDetail label="Prescription" value={selected.prescriptionText} />}
              {selected.consultationNotesText && <AppointmentDetail label="Consultation notes" value={selected.consultationNotesText} />}
            </dl>
            <div className="mt-5 flex flex-wrap gap-2">
              <Link href={`/doctors/${encodeURIComponent(selected.doctorId)}`} className="inline-flex items-center rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">View doctor</Link>
              {selected.status === "pending_payment" && <button type="button" onClick={() => void payAppointment(selected.id)} disabled={busyId === selected.id} className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60"><CreditCard aria-hidden="true" size={16} /> Pay now</button>}
              {(selected.status === "pending_payment" || selected.status === "in_person_unpaid") && <button type="button" onClick={() => void cancelAppointment(selected.id)} disabled={busyId === selected.id} className="inline-flex items-center gap-2 rounded-lg border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-60"><XCircle aria-hidden="true" size={16} /> Cancel appointment</button>}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

function AppointmentDetail({ label, value }: { label: string; value: string }) {
  return <div className="grid gap-1 py-3 sm:grid-cols-[180px_1fr] sm:gap-4"><dt className="text-sm text-slate-500">{label}</dt><dd className="whitespace-pre-wrap break-words text-sm font-medium text-slate-800">{value}</dd></div>;
}
