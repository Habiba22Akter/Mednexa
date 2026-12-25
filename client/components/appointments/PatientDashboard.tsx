"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CalendarDays,
  CheckCircle2,
  Clock3,
  CreditCard,
  Download,
  FileText,
  RotateCcw,
  X,
  XCircle,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { API_URL, apiRequest } from "@/lib/api";

type AppointmentStatus =
  | "pending_payment"
  | "confirmed"
  | "in_person_unpaid"
  | "in_person_paid"
  | "cancelled"
  | "payment_failed";

interface AppointmentItem {
  id: string;
  doctorId: string;
  doctorName: string;
  startsAt: string | null;
  status: AppointmentStatus;
  consultationStatus: "pending" | "in_progress" | "completed";
  prescriptionText: string;
  consultationNotesText: string;
  feedbackRating: number | null;
  mode: "online" | "in_person";
  amount: number;
  currency: string;
  createdAt: string;
}

interface AppointmentsResponse {
  success: boolean;
  data: AppointmentItem[];
}

interface CancelResponse {
  success: boolean;
  data: { id: string; status: "cancelled" };
}

function formatDhakaTime(value: string | null) {
  if (!value) return "Time unavailable";
  return new Intl.DateTimeFormat("en-BD", {
    timeZone: "Asia/Dhaka",
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function formatMoney(amount: number, currency: string) {
  return new Intl.NumberFormat("en", {
    style: "currency",
    currency: currency.toUpperCase(),
  }).format(amount / 100);
}

function isCompleted(item: AppointmentItem, now: number | null) {
  return (
    item.consultationStatus === "completed" ||
    ((item.status === "confirmed" || item.status === "in_person_paid") &&
      item.startsAt !== null &&
      now !== null &&
      new Date(item.startsAt).getTime() < now)
  );
}

function isPast(item: AppointmentItem, now: number | null) {
  return item.startsAt !== null && now !== null && new Date(item.startsAt).getTime() < now;
}

function statusLabel(item: AppointmentItem, now: number | null) {
  if (isCompleted(item, now)) return "Completed";
  if (item.status === "pending_payment") return "Pending";
  if (item.status === "confirmed") return "Confirmed";
  if (item.status === "in_person_unpaid") return "Pay at clinic";
  if (item.status === "in_person_paid") return "Paid at clinic";
  if (item.status === "cancelled") return "Cancelled";
  return "Payment failed";
}

function statusClass(item: AppointmentItem, now: number | null) {
  if (
    isCompleted(item, now) ||
    item.status === "confirmed" ||
    item.status === "in_person_paid"
  ) {
    return "bg-green-50 text-green-800";
  }
  if (item.status === "pending_payment" || item.status === "in_person_unpaid") {
    return "bg-amber-50 text-amber-800";
  }
  if (item.status === "cancelled") return "bg-slate-100 text-slate-700";
  return "bg-red-50 text-red-800";
}

function downloadRecord(title: string, text: string, appointmentId: string) {
  const url = URL.createObjectURL(new Blob([`${title}\n\n${text}`], { type: "text/plain;charset=utf-8" }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `${title.toLowerCase().replaceAll(" ", "-")}-${appointmentId}.txt`;
  anchor.click();
  URL.revokeObjectURL(url);
}

function AppointmentCard({
  item,
  now,
  cancelling,
  paying,
  onCancel,
  onPay,
}: {
  item: AppointmentItem;
  now: number | null;
  cancelling: boolean;
  paying: boolean;
  onCancel: (appointmentId: string) => void;
  onPay: (appointmentId: string) => void;
}) {
  const [detailsOpen, setDetailsOpen] = useState(false);
  const canCancel = item.status === "pending_payment" || item.status === "in_person_unpaid";
  const canPay = item.status === "pending_payment";

  return (
    <>
      <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-bold text-slate-900">{item.doctorName}</h3>
          <p className="mt-1 flex items-center gap-2 text-sm text-slate-600">
            <CalendarDays aria-hidden="true" size={16} />
            {formatDhakaTime(item.startsAt)}
          </p>
        </div>
        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusClass(item, now)}`}>
          {statusLabel(item, now)}
        </span>
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
        <p className="font-semibold text-slate-800">{formatMoney(item.amount, item.currency)}</p>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setDetailsOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            <FileText aria-hidden="true" size={16} />
            Details
          </button>
        {item.status === "pending_payment" && (
          <button
            type="button"
            onClick={() => onPay(item.id)}
            disabled={paying || cancelling}
            className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-3 py-2 text-sm font-semibold text-white transition hover:bg-teal-800 disabled:cursor-wait disabled:opacity-60"
          >
            <CreditCard aria-hidden="true" size={16} />
            {paying ? "Opening checkout…" : "Pay now"}
          </button>
        )}
        {canCancel && (
            <button
              type="button"
              onClick={() => onCancel(item.id)}
              disabled={cancelling || paying}
              className="inline-flex items-center gap-2 rounded-lg border border-red-200 px-3 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-50 disabled:cursor-wait disabled:opacity-60"
            >
              <XCircle aria-hidden="true" size={16} />
              {cancelling ? "Cancelling…" : "Cancel appointment"}
            </button>
        )}
        </div>
      </div>
      {(item.prescriptionText || item.consultationNotesText) && (
        <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
          {item.prescriptionText && <button type="button" onClick={() => downloadRecord("Prescription", item.prescriptionText, item.id)} className="rounded-lg border border-teal-200 px-3 py-2 text-sm font-semibold text-teal-800 hover:bg-teal-50">Download prescription</button>}
          {item.consultationNotesText && <button type="button" onClick={() => downloadRecord("Consultation notes", item.consultationNotesText, item.id)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">Download consultation notes</button>}
        </div>
      )}
      </article>
      {detailsOpen && (
      <div
        className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm"
        onMouseDown={(event) => {
          if (event.target === event.currentTarget) setDetailsOpen(false);
        }}
      >
        <section
          role="dialog"
          aria-modal="true"
          aria-labelledby={`appointment-details-${item.id}`}
          className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 id={`appointment-details-${item.id}`} className="text-xl font-bold text-slate-950">Appointment details</h2>
              <p className="mt-1 text-sm text-slate-600">Booking and payment information</p>
            </div>
            <button type="button" onClick={() => setDetailsOpen(false)} aria-label="Close details" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-800">
              <X aria-hidden="true" size={20} />
            </button>
          </div>
          <dl className="mt-5 divide-y divide-slate-100 border-y border-slate-100">
            <DetailRow label="Specialist" value={item.doctorName} />
            <DetailRow label="Appointment date and time" value={formatDhakaTime(item.startsAt)} />
            <DetailRow label="Booking date" value={formatDhakaTime(item.createdAt)} />
            <DetailRow label="Consultation type" value={item.mode === "online" ? "Online consultation" : "In-person consultation"} />
            <DetailRow label="Consultation fee" value={formatMoney(item.amount, item.currency)} />
            <DetailRow label="Appointment status" value={statusLabel(item, now)} />
            <DetailRow label="Payment status" value={item.status === "confirmed" || item.status === "in_person_paid" ? "Paid" : item.status === "pending_payment" || item.status === "in_person_unpaid" ? "Pending" : statusLabel(item, now)} />
            <DetailRow label="Consultation progress" value={item.consultationStatus.replaceAll("_", " ").replace(/^./, (letter) => letter.toUpperCase())} />
            {item.prescriptionText && <DetailRow label="Prescription" value={item.prescriptionText} />}
            {item.consultationNotesText && <DetailRow label="Consultation notes" value={item.consultationNotesText} />}
          </dl>
          <div className="mt-5 flex flex-wrap gap-2">
            <Link href={`/doctors/${encodeURIComponent(item.doctorId)}`} className="inline-flex items-center rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">
              View doctor
            </Link>
            {canPay && (
              <button type="button" onClick={() => onPay(item.id)} disabled={paying || cancelling} className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60">
                <CreditCard aria-hidden="true" size={16} /> {paying ? "Opening checkout…" : "Pay now"}
              </button>
            )}
            {canCancel && (
              <button type="button" onClick={() => onCancel(item.id)} disabled={cancelling || paying} className="inline-flex items-center gap-2 rounded-lg border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-60">
                <XCircle aria-hidden="true" size={16} /> {cancelling ? "Cancelling…" : "Cancel appointment"}
              </button>
            )}
          </div>
        </section>
      </div>
      )}
    </>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid gap-1 py-3 sm:grid-cols-[180px_1fr] sm:gap-4">
      <dt className="text-sm text-slate-500">{label}</dt>
      <dd className="whitespace-pre-wrap break-words text-sm font-medium text-slate-800">{value}</dd>
    </div>
  );
}

export default function PatientDashboard() {
  const router = useRouter();
  const [items, setItems] = useState<AppointmentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [cancellingId, setCancellingId] = useState("");
  const [payingId, setPayingId] = useState("");
  const [error, setError] = useState("");
  const [now, setNow] = useState<number | null>(null);

  const loadAppointments = useCallback(async (isRefresh = false) => {
    setError("");
    if (isRefresh) setRefreshing(true);
    else setLoading(true);

    try {
      const response = await apiRequest<AppointmentsResponse>("/v1/appointments/mine", {
        credentials: "include",
      });
      setItems(response.data);
    } catch (reason) {
      if (reason instanceof Error && reason.message.toLowerCase().includes("authentication")) {
        router.replace("/login?redirect=/dashboard/patient");
        return;
      }
      setError(reason instanceof Error ? reason.message : "Could not load your dashboard.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [router]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setNow(Date.now());
      void loadAppointments();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadAppointments]);

  const upcoming = useMemo(
    () =>
      items.filter(
        (item) =>
          (item.status === "pending_payment" ||
            item.status === "confirmed" ||
            item.status === "in_person_unpaid" ||
            item.status === "in_person_paid") &&
          !isCompleted(item, now) &&
          !isPast(item, now),
      ),
    [items, now],
  );
  const past = useMemo(
    () =>
      items.filter(
        (item) =>
          isCompleted(item, now) ||
          isPast(item, now) ||
          item.status === "cancelled" ||
          item.status === "payment_failed",
      ),
    [items, now],
  );
  const paidAppointments = useMemo(
    () => items.filter((item) => item.status === "confirmed" || item.status === "in_person_paid"),
    [items],
  );
  const completedCount = items.filter((item) => isCompleted(item, now)).length;
  const [feedbackSubmittingId, setFeedbackSubmittingId] = useState("");

  async function cancelAppointment(appointmentId: string) {
    if (!window.confirm("Cancel this appointment?")) {
      return;
    }
    setCancellingId(appointmentId);
    setError("");
    try {
      await apiRequest<CancelResponse>(
        `/v1/appointments/mine/${encodeURIComponent(appointmentId)}/cancel`,
        { method: "POST", credentials: "include" },
      );
      setItems((current) =>
        current.map((item) =>
          item.id === appointmentId ? { ...item, status: "cancelled" } : item,
        ),
      );
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not cancel this appointment.");
    } finally {
      setCancellingId("");
    }
  }

  async function payAppointment(appointmentId: string) {
    setPayingId(appointmentId);
    setError("");
    try {
      const response = await apiRequest<{ success: boolean; data: { checkoutUrl: string } }>(
        `/v1/appointments/mine/${encodeURIComponent(appointmentId)}/pay`,
        { method: "POST", credentials: "include" },
      );
      window.location.assign(response.data.checkoutUrl);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not open payment checkout.");
    } finally {
      setPayingId("");
    }
  }

  async function submitFeedback(appointmentId: string, rating: number) {
    setFeedbackSubmittingId(appointmentId);
    setError("");
    try {
      await apiRequest(`/v1/appointments/mine/${encodeURIComponent(appointmentId)}/feedback`, {
        method: "PATCH",
        credentials: "include",
        body: JSON.stringify({ rating }),
      });
      setItems((current) =>
        current.map((item) =>
          item.id === appointmentId ? { ...item, feedbackRating: rating } : item,
        ),
      );
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not submit your rating.");
    } finally {
      setFeedbackSubmittingId("");
    }
  }

  if (loading) {
    return (
      <p className="rounded-xl bg-white p-8 text-center text-slate-600">
        Loading your dashboard…
      </p>
    );
  }

  return (
    <div className="space-y-8">
      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-red-800"
        >
          <p>{error}</p>
          <button
            type="button"
            onClick={() => void loadAppointments(true)}
            disabled={refreshing}
            className="rounded-lg border border-red-300 px-3 py-1.5 text-sm font-semibold hover:bg-red-100 disabled:opacity-60"
          >
            Try again
          </button>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <SummaryCard
          icon={<Clock3 aria-hidden="true" size={20} />}
          label="Upcoming"
          value={upcoming.length}
          tone="teal"
        />
        <SummaryCard
          icon={<CheckCircle2 aria-hidden="true" size={20} />}
          label="Completed"
          value={completedCount}
          tone="green"
        />
        <SummaryCard
          icon={<CreditCard aria-hidden="true" size={20} />}
          label="Payments"
          value={paidAppointments.length}
          tone="blue"
        />
      </div>

      <section aria-labelledby="upcoming-heading">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="upcoming-heading" className="text-2xl font-bold text-slate-950">
              Upcoming appointments
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Pending bookings can be cancelled here.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void loadAppointments(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
          >
            <RotateCcw aria-hidden="true" size={15} className={refreshing ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>
        {upcoming.length > 0 ? (
          <div className="grid gap-4">
            {upcoming.map((item) => (
              <AppointmentCard
                key={item.id}
                item={item}
                now={now}
                cancelling={cancellingId === item.id}
                paying={payingId === item.id}
                onCancel={cancelAppointment}
                onPay={payAppointment}
              />
            ))}
          </div>
        ) : (
          <EmptyState message="You have no upcoming appointments." />
        )}
      </section>

      <section aria-labelledby="history-heading">
        <h2 id="history-heading" className="mb-4 text-2xl font-bold text-slate-950">
          Appointment history
        </h2>
        {past.length > 0 ? (
          <div className="grid gap-4">
            {past.map((item) => (
              <div key={item.id} className="space-y-3">
                <AppointmentCard
                  item={item}
                  now={now}
                  cancelling={false}
                  paying={false}
                  onCancel={cancelAppointment}
                  onPay={payAppointment}
                />
                {item.consultationStatus === "completed" && (
                  <FeedbackRating
                    value={item.feedbackRating}
                    submitting={feedbackSubmittingId === item.id}
                    onRate={(rating) => void submitFeedback(item.id, rating)}
                  />
                )}
              </div>
            ))}
          </div>
        ) : (
          <EmptyState message="Your completed or cancelled appointments will appear here." />
        )}
      </section>

      <section aria-labelledby="payments-heading">
        <div className="mb-4">
          <h2 id="payments-heading" className="text-2xl font-bold text-slate-950">
            Payment history
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Confirmed appointment payments and their provider-issued receipts.
          </p>
        </div>
        {paidAppointments.length > 0 ? (
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
            {paidAppointments.map((item, index) => (
              <div
                key={item.id}
                className={`flex flex-wrap items-center justify-between gap-4 p-5 ${
                  index > 0 ? "border-t border-slate-100" : ""
                }`}
              >
                <div>
                  <p className="font-semibold text-slate-900">{item.doctorName}</p>
                  <p className="mt-1 text-sm text-slate-600">
                    Appointment: {formatDhakaTime(item.startsAt)}
                  </p>
                  <p className="mt-1 text-sm font-medium text-green-700">
                    {item.status === "in_person_paid" ? "Paid at clinic" : "Payment confirmed"}
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <p className="font-semibold text-slate-900">
                    {formatMoney(item.amount, item.currency)}
                  </p>
                  <a
                    href={`${API_URL}/v1/appointments/mine/${encodeURIComponent(item.id)}/receipt`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-lg border border-teal-200 px-3 py-2 text-sm font-semibold text-teal-800 hover:bg-teal-50"
                  >
                    <Download aria-hidden="true" size={16} />
                    Receipt
                  </a>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState message="Confirmed payments will appear here." />
        )}
      </section>

      {items.length === 0 && !error && (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
          <p className="text-slate-700">Start by finding a specialist for your care.</p>
          <Link
            href="/doctors"
            className="mt-4 inline-block rounded-lg bg-teal-700 px-5 py-3 font-semibold text-white hover:bg-teal-800"
          >
            Find a specialist
          </Link>
        </div>
      )}
    </div>
  );
}

function SummaryCard({
  icon,
  label,
  value,
  tone,
}: {
  icon: ReactNode;
  label: string;
  value: number;
  tone: "teal" | "green" | "blue";
}) {
  const tones = {
    teal: "bg-teal-50 text-teal-800",
    green: "bg-green-50 text-green-800",
    blue: "bg-blue-50 text-blue-800",
  };
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <span className={`inline-flex rounded-xl p-2.5 ${tones[tone]}`}>{icon}</span>
      <p className="mt-4 text-sm font-medium text-slate-600">{label}</p>
      <p className="mt-1 text-3xl font-bold text-slate-950">{value}</p>
    </div>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <p className="rounded-xl border border-slate-200 bg-white p-6 text-center text-slate-600">
      {message}
    </p>
  );
}

function FeedbackRating({
  value,
  submitting,
  onRate,
}: {
  value: number | null;
  submitting: boolean;
  onRate: (rating: number) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white px-5 py-3">
      <p className="text-sm font-medium text-slate-700">
        {value ? `Your rating: ${value}/5` : "Rate this consultation"}
      </p>
      {value ? (
        <span aria-label={`${value} out of 5 stars`} className="text-amber-500">
          {"★".repeat(value)}{"☆".repeat(5 - value)}
        </span>
      ) : (
        <div role="group" aria-label="Consultation rating" className="flex gap-1">
          {[1, 2, 3, 4, 5].map((rating) => (
            <button
              key={rating}
              type="button"
              onClick={() => onRate(rating)}
              disabled={submitting}
              aria-label={`Rate ${rating} out of 5`}
              className="rounded px-1 text-xl text-amber-500 hover:bg-amber-50 disabled:opacity-50"
            >
              ★
            </button>
          ))}
        </div>
      )}
      {submitting && <span className="text-xs text-slate-500">Saving…</span>}
    </div>
  );
}
