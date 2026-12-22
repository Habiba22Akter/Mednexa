"use client";

import {
  BarChart3,
  CalendarDays,
  CheckCircle2,
  Clock3,
  MapPin,
  Pencil,
  Plus,
  RefreshCw,
  Stethoscope,
  Trash2,
  UserRound,
  X,
} from "lucide-react";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { apiRequest } from "@/lib/api";

interface OperatorProfile {
  doctorId: string;
  doctorName: string;
  department: string;
  clinicAffiliation: string;
  location: string;
  consultationFee: number;
  currency: string;
}

interface ScheduleSlot {
  id: string;
  startsAt: string;
  endsAt: string;
  consultationFee: number;
  currency: string;
  mode: "online" | "in_person";
  status: "available" | "held" | "booked";
}

interface QueueAppointment {
  id: string;
  patient: { name: string; email: string | null; phoneNumber: string | null };
  startsAt: string | null;
  endsAt: string | null;
  status: "confirmed" | "in_person_unpaid" | "in_person_paid";
  consultationStatus: "pending" | "in_progress" | "completed";
  attendanceStatus: "attended" | "no_show" | null;
  mode: "online" | "in_person";
  amount: number;
  currency: string;
  feedbackRating: number | null;
  patientMedicalHistory: string;
  patientSymptoms: string;
  prescriptionText: string;
  consultationNotesText: string;
}

interface Analytics {
  totalAppointments: number;
  paidAppointments: number;
  revenue: Array<{ currency: string; amount: number; count: number }>;
  feedbackAverage: number | null;
  feedbackCount: number;
}

interface DataResponse<T> {
  success: boolean;
  data: T;
}

interface ScheduleDraft {
  date: string;
  startsAt: string;
  endsAt: string;
  consultationFee: string;
  mode: "online" | "in_person";
}

const blankDraft: ScheduleDraft = {
  date: "",
  startsAt: "",
  endsAt: "",
  consultationFee: "",
  mode: "online",
};

function dhakaDateTime(value: string) {
  return new Intl.DateTimeFormat("en-BD", {
    timeZone: "Asia/Dhaka",
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function dhakaDateField(value: string) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date(value));
  const values = Object.fromEntries(parts.map(({ type, value: part }) => [type, part]));
  return `${values.year}-${values.month}-${values.day}`;
}

function dhakaTimeField(value: string) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Dhaka",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(value));
  const values = Object.fromEntries(parts.map(({ type, value: part }) => [type, part]));
  return `${values.hour}:${values.minute}`;
}

function toDhakaIso(date: string, time: string) {
  return new Date(`${date}T${time}:00+06:00`).toISOString();
}

function slotDurationMinutes(start: string, end: string) {
  if (!start || !end) return null;
  const [startHour, startMinute] = start.split(":").map(Number);
  const [endHour, endMinute] = end.split(":").map(Number);
  return endHour * 60 + endMinute - (startHour * 60 + startMinute);
}

function dhakaDateString(date: Date) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

function validateSlotDraft(draft: ScheduleDraft) {
  if (draft.date) {
    const today = dhakaDateString(new Date());
    const lastAllowedDate = new Date(`${today}T00:00:00Z`);
    lastAllowedDate.setUTCDate(lastAllowedDate.getUTCDate() + 180);
    const lastAllowed = lastAllowedDate.toISOString().slice(0, 10);
    if (draft.date < today) return "Choose today or a future date.";
    if (draft.date > lastAllowed) return "Slots can only be scheduled up to 180 days ahead.";
    if (draft.date === today && draft.startsAt) {
      const startsAt = new Date(`${draft.date}T${draft.startsAt}:00+06:00`);
      if (startsAt <= new Date()) return "Choose a start time that is still in the future.";
    }
  }

  const duration = slotDurationMinutes(draft.startsAt, draft.endsAt);
  if (duration !== null && duration < 15) return "A slot must be at least 15 minutes long.";
  if (duration !== null && duration > 240) return "A slot cannot be longer than 4 hours. Shorten this time range.";
  return "";
}

function formatMoney(amount: number, currency: string) {
  return new Intl.NumberFormat("en", {
    style: "currency",
    currency: currency.toUpperCase(),
  }).format(amount / 100);
}

export default function OperatorDashboard() {
  const router = useRouter();
  const [profile, setProfile] = useState<OperatorProfile | null>(null);
  const [slots, setSlots] = useState<ScheduleSlot[]>([]);
  const [appointments, setAppointments] = useState<QueueAppointment[]>([]);
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [draft, setDraft] = useState<ScheduleDraft>(blankDraft);
  const [editingSlotId, setEditingSlotId] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [savingSchedule, setSavingSchedule] = useState(false);
  const [scheduleValidationError, setScheduleValidationError] = useState("");
  const [busyAction, setBusyAction] = useState("");
  const [error, setError] = useState("");

  const loadDashboard = useCallback(async (refresh = false) => {
    setError("");
    if (refresh) setRefreshing(true);
    else setLoading(true);
    try {
      const [profileResponse, slotsResponse, queueResponse, analyticsResponse] =
        await Promise.all([
          apiRequest<DataResponse<OperatorProfile>>("/v1/operators/me", {
            credentials: "include",
          }),
          apiRequest<DataResponse<ScheduleSlot[]>>("/v1/operators/me/slots", {
            credentials: "include",
          }),
          apiRequest<DataResponse<QueueAppointment[]>>("/v1/operators/me/appointments", {
            credentials: "include",
          }),
          apiRequest<DataResponse<Analytics>>("/v1/operators/me/analytics", {
            credentials: "include",
          }),
        ]);
      setProfile(profileResponse.data);
      setSlots(slotsResponse.data);
      setAppointments(queueResponse.data);
      setAnalytics(analyticsResponse.data);
    } catch (reason) {
      if (reason instanceof Error && reason.message.toLowerCase().includes("authentication")) {
        router.replace("/login?redirect=/dashboard/operator");
        return;
      }
      setError(reason instanceof Error ? reason.message : "Could not load the operator dashboard.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [router]);

  useEffect(() => {
    const timer = window.setTimeout(() => void loadDashboard(), 0);
    return () => window.clearTimeout(timer);
  }, [loadDashboard]);

  useEffect(() => {
    if (!loading && window.location.hash === "#patient-queue") {
      document.getElementById("patient-queue")?.scrollIntoView({ behavior: "smooth" });
    }
  }, [loading]);

  function startEditing(slot: ScheduleSlot) {
    setEditingSlotId(slot.id);
    setDraft({
      date: dhakaDateField(slot.startsAt),
      startsAt: dhakaTimeField(slot.startsAt),
      endsAt: dhakaTimeField(slot.endsAt),
      consultationFee: slot.consultationFee.toString(),
      mode: slot.mode,
    });
    setScheduleValidationError("");
  }

  function clearDraft() {
    setEditingSlotId("");
    setDraft(blankDraft);
    setScheduleValidationError("");
  }

  function updateDraft(changes: Partial<ScheduleDraft>) {
    const nextDraft = { ...draft, ...changes };
    setDraft(nextDraft);
    setScheduleValidationError(validateSlotDraft(nextDraft));
  }

  async function saveSlot(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const validationMessage = validateSlotDraft(draft);
    if (validationMessage) {
      setScheduleValidationError(validationMessage);
      return;
    }
    if (!draft.date || !draft.startsAt || !draft.endsAt || !profile) {
      setError("Complete the date, start time, end time, and fee.");
      return;
    }
    setSavingSchedule(true);
    setError("");
    try {
      const payload = {
        startsAt: toDhakaIso(draft.date, draft.startsAt),
        endsAt: toDhakaIso(draft.date, draft.endsAt),
        consultationFee: profile.consultationFee,
        mode: draft.mode,
      };
      await apiRequest<DataResponse<ScheduleSlot>>(
        editingSlotId
          ? `/v1/operators/me/slots/${encodeURIComponent(editingSlotId)}`
          : "/v1/operators/me/slots",
        {
          method: editingSlotId ? "PATCH" : "POST",
          credentials: "include",
          body: JSON.stringify(payload),
        },
      );
      clearDraft();
      await loadDashboard(true);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not save this schedule slot.");
    } finally {
      setSavingSchedule(false);
    }
  }

  async function removeSlot(slotId: string) {
    if (!window.confirm("Remove this available time slot?")) return;
    setBusyAction(slotId);
    setError("");
    try {
      await apiRequest(`/v1/operators/me/slots/${encodeURIComponent(slotId)}`, {
        method: "DELETE",
        credentials: "include",
      });
      setSlots((current) => current.filter((slot) => slot.id !== slotId));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not remove this slot.");
    } finally {
      setBusyAction("");
    }
  }

  async function updateAppointment(
    appointmentId: string,
    action: "attendance" | "progress" | "payment",
    value?: string,
  ) {
    const actionKey = `${appointmentId}:${action}`;
    setBusyAction(actionKey);
    setError("");
    try {
      const body =
        action === "attendance"
          ? { attendanceStatus: value }
          : action === "progress"
            ? { consultationStatus: value }
            : undefined;
      await apiRequest(
        `/v1/operators/me/appointments/${encodeURIComponent(appointmentId)}/${action}`,
        {
          method: "PATCH",
          credentials: "include",
          ...(body ? { body: JSON.stringify(body) } : {}),
        },
      );
      await loadDashboard(true);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not update this appointment.");
    } finally {
      setBusyAction("");
    }
  }

  async function saveClinicalRecord(appointmentId: string, prescriptionText: string, consultationNotesText: string) {
    setBusyAction(`${appointmentId}:clinical-record`);
    setError("");
    try {
      await apiRequest(`/v1/operators/me/appointments/${encodeURIComponent(appointmentId)}/clinical-record`, {
        method: "PATCH",
        credentials: "include",
        body: JSON.stringify({ prescriptionText, consultationNotesText }),
      });
      await loadDashboard(true);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not save the clinical record.");
    } finally {
      setBusyAction("");
    }
  }

  if (loading) {
    return <p className="rounded-xl bg-white p-8 text-center text-slate-600">Loading dashboard…</p>;
  }

  if (error && !profile) {
    return (
      <div role="alert" className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-amber-950">
        <h2 className="font-bold">Operator dashboard unavailable</h2>
        <p className="mt-2 leading-6">{error}</p>
        <p className="mt-2 text-sm leading-6">
          Access requires a verified operator account and a verified specialist profile securely linked by an administrator.
        </p>
        <button
          type="button"
          onClick={() => void loadDashboard(true)}
          disabled={refreshing}
          className="mt-4 rounded-lg border border-amber-400 px-4 py-2 text-sm font-semibold hover:bg-amber-100 disabled:opacity-60"
        >
          Try again
        </button>
      </div>
    );
  }

  if (!profile || !analytics) return null;

  return (
    <div className="space-y-8">
      {error && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-red-800">
          <p>{error}</p>
          <button
            type="button"
            onClick={() => void loadDashboard(true)}
            disabled={refreshing}
            className="rounded-lg border border-red-300 px-3 py-1.5 text-sm font-semibold hover:bg-red-100 disabled:opacity-60"
          >
            Refresh data
          </button>
        </div>
      )}

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm font-bold uppercase tracking-wider text-teal-700">Linked specialist profile</p>
            <h2 className="mt-2 text-2xl font-bold text-slate-950">{profile.doctorName}</h2>
            <p className="mt-1 text-slate-600">{profile.department}</p>
            <p className="mt-3 flex items-center gap-2 text-sm text-slate-600">
              <MapPin aria-hidden="true" size={16} />
              {profile.clinicAffiliation} · {profile.location}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void loadDashboard(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
          >
            <RefreshCw aria-hidden="true" size={15} className={refreshing ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>
      </section>

      <section aria-labelledby="analytics-heading">
        <h2 id="analytics-heading" className="mb-4 flex items-center gap-2 text-2xl font-bold text-slate-950">
          <BarChart3 aria-hidden="true" className="text-teal-700" />
          Analytics &amp; earnings
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <MetricCard label="Appointments" value={analytics.totalAppointments.toString()} />
          <MetricCard label="Payments collected" value={analytics.paidAppointments.toString()} />
          <MetricCard
            label="Patient feedback"
            value={analytics.feedbackAverage === null ? "No ratings yet" : `${analytics.feedbackAverage.toFixed(1)} / 5`}
            detail={analytics.feedbackCount > 0 ? `${analytics.feedbackCount} ratings` : undefined}
          />
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm font-medium text-slate-600">Revenue</p>
            {analytics.revenue.length ? (
              analytics.revenue.map((entry) => (
                <p key={entry.currency} className="mt-2 text-xl font-bold text-slate-950">
                  {formatMoney(entry.amount, entry.currency)}
                  <span className="ml-2 text-xs font-medium text-slate-500">{entry.count} payments</span>
                </p>
              ))
            ) : (
              <p className="mt-2 text-xl font-bold text-slate-950">No payments yet</p>
            )}
          </div>
        </div>
      </section>

      <section aria-labelledby="schedule-heading" className="grid gap-6 xl:grid-cols-[0.85fr_1.15fr]">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 id="schedule-heading" className="flex items-center gap-2 text-xl font-bold text-slate-950">
            {editingSlotId ? <Pencil aria-hidden="true" size={20} /> : <Plus aria-hidden="true" size={20} />}
            {editingSlotId ? "Edit schedule slot" : "Create a schedule slot"}
          </h2>
          <p className="mt-2 text-sm text-slate-600">Schedule times use Asia/Dhaka. Slots may be 15 minutes to 4 hours.</p>
          <form onSubmit={saveSlot} className="mt-5 space-y-4">
            <div>
              <label htmlFor="operator-slot-date" className="mb-1.5 block text-sm font-medium text-slate-700">
                Date
              </label>
              <input
                id="operator-slot-date"
                type="date"
                required
                value={draft.date}
                onChange={(event) => updateDraft({ date: event.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-slate-900 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="operator-slot-start" className="mb-1.5 block text-sm font-medium text-slate-700">
                  Start time
                </label>
                <input
                  id="operator-slot-start"
                  type="time"
                  required
                  value={draft.startsAt}
                  onChange={(event) => updateDraft({ startsAt: event.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-slate-900 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
                />
              </div>
              <div>
                <label htmlFor="operator-slot-end" className="mb-1.5 block text-sm font-medium text-slate-700">
                  End time
                </label>
                <input
                  id="operator-slot-end"
                  type="time"
                  required
                  value={draft.endsAt}
                  onChange={(event) => updateDraft({ endsAt: event.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-slate-900 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
                />
              </div>
            </div>
            {scheduleValidationError && (
              <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
                {scheduleValidationError}
              </p>
            )}
            <div>
              <label htmlFor="operator-slot-fee" className="mb-1.5 block text-sm font-medium text-slate-700">
                Consultation fee ({profile.currency})
              </label>
              <input
                id="operator-slot-fee"
                type="text"
                readOnly
                value={profile ? new Intl.NumberFormat("en-BD", { maximumFractionDigits: 2 }).format(profile.consultationFee) : ""}
                aria-describedby="operator-slot-fee-help"
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-slate-700"
              />
              <p id="operator-slot-fee-help" className="mt-1.5 text-xs text-slate-500">
                Uses the fee from this specialist&apos;s directory profile.
              </p>
            </div>
            <div>
              <label htmlFor="operator-slot-mode" className="mb-1.5 block text-sm font-medium text-slate-700">
                Consultation mode
              </label>
              <select
                id="operator-slot-mode"
                value={draft.mode}
                onChange={(event) => setDraft((current) => ({ ...current, mode: event.target.value as ScheduleDraft["mode"] }))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-slate-900 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
              >
                <option value="online">Online · secure online payment</option>
                <option value="in_person">In-Person · pay at clinic</option>
              </select>
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={savingSchedule || Boolean(scheduleValidationError)}
                className="rounded-lg bg-teal-700 px-5 py-3 font-semibold text-white hover:bg-teal-800 disabled:cursor-wait disabled:opacity-60"
              >
                {savingSchedule ? "Saving…" : editingSlotId ? "Save changes" : "Create slot"}
              </button>
              {editingSlotId && (
                <button
                  type="button"
                  onClick={clearDraft}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-3 font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <X aria-hidden="true" size={16} />
                  Stop editing
                </button>
              )}
            </div>
          </form>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="flex items-center gap-2 text-xl font-bold text-slate-950">
            <CalendarDays aria-hidden="true" className="text-teal-700" size={21} />
            Schedule &amp; slots
          </h2>
          <div className="mt-5 grid gap-3">
            {slots.length ? slots.map((slot) => (
              <article key={slot.id} className="rounded-xl border border-slate-200 p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-slate-900">{dhakaDateTime(slot.startsAt)}</p>
                    <p className="mt-1 text-sm text-slate-600">
                      Until {dhakaDateTime(slot.endsAt)} · {formatMoney(Math.round(slot.consultationFee * 100), slot.currency)}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {slot.mode === "online" ? "Online" : "In-person"} · {slot.status.replace("_", " ")}
                    </p>
                  </div>
                  {slot.status === "available" && (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => startEditing(slot)}
                        aria-label="Edit slot"
                        className="rounded-lg border border-slate-300 p-2 text-slate-700 hover:bg-slate-50"
                      >
                        <Pencil aria-hidden="true" size={16} />
                      </button>
                      <button
                        type="button"
                        onClick={() => void removeSlot(slot.id)}
                        disabled={busyAction === slot.id}
                        aria-label="Remove slot"
                        className="rounded-lg border border-red-200 p-2 text-red-700 hover:bg-red-50 disabled:opacity-50"
                      >
                        <Trash2 aria-hidden="true" size={16} />
                      </button>
                    </div>
                  )}
                </div>
              </article>
            )) : (
              <p className="rounded-xl bg-slate-50 p-5 text-sm text-slate-600">No schedule slots in this date range.</p>
            )}
          </div>
        </div>
      </section>

      <section id="patient-queue" aria-labelledby="queue-heading">
        <h2 id="queue-heading" className="mb-4 flex items-center gap-2 text-2xl font-bold text-slate-950">
          <UserRound aria-hidden="true" className="text-teal-700" />
          My patients queue
        </h2>
        <p className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-950">
          Optional medical history and symptoms are patient-provided for this appointment. Keep consultation notes and prescriptions relevant to the visit.
        </p>
        {appointments.length ? (
          <div className="grid gap-4">
            {appointments.map((appointment) => (
              <QueueCard
                key={appointment.id}
                appointment={appointment}
                busyAction={busyAction}
                onAction={updateAppointment}
                onSaveRecord={saveClinicalRecord}
              />
            ))}
          </div>
        ) : (
          <p className="rounded-xl border border-slate-200 bg-white p-6 text-center text-slate-600">
            Scheduled patient appointments will appear here.
          </p>
        )}
      </section>
    </div>
  );
}

function MetricCard({ label, value, detail }: { label: string; value: string; detail?: string }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-sm font-medium text-slate-600">{label}</p>
      <p className="mt-2 text-2xl font-bold text-slate-950">{value}</p>
      {detail && <p className="mt-1 text-xs text-slate-500">{detail}</p>}
    </div>
  );
}

function QueueCard({
  appointment,
  busyAction,
  onAction,
  onSaveRecord,
}: {
  appointment: QueueAppointment;
  busyAction: string;
  onAction: (id: string, action: "attendance" | "progress" | "payment", value?: string) => void;
  onSaveRecord: (id: string, prescriptionText: string, consultationNotesText: string) => void;
}) {
  const pending = appointment.consultationStatus === "pending";
  const [prescriptionText, setPrescriptionText] = useState(appointment.prescriptionText);
  const [consultationNotesText, setConsultationNotesText] = useState(appointment.consultationNotesText);
  function downloadNotes() {
    const content = `Consultation notes\nPatient: ${appointment.patient.name}\nDate: ${appointment.startsAt ? dhakaDateTime(appointment.startsAt) : "Unavailable"}\n\n${consultationNotesText}`;
    const url = URL.createObjectURL(new Blob([content], { type: "text/plain;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `consultation-notes-${appointment.id}.txt`;
    anchor.click();
    URL.revokeObjectURL(url);
  }
  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold text-slate-950">{appointment.patient.name}</h3>
          <p className="mt-1 text-sm text-slate-600">
            {appointment.patient.email ?? "No email"}{appointment.patient.phoneNumber ? ` · ${appointment.patient.phoneNumber}` : ""}
          </p>
          <p className="mt-2 flex items-center gap-2 text-sm text-slate-600">
            <Clock3 aria-hidden="true" size={15} />
            {appointment.startsAt ? dhakaDateTime(appointment.startsAt) : "Appointment time unavailable"}
            {" · "}
            {appointment.mode === "online" ? "Online" : "In-person"}
          </p>
        </div>
        <div className="text-right">
          <p className="font-semibold text-slate-900">{formatMoney(appointment.amount, appointment.currency)}</p>
          <p className="mt-1 text-xs text-slate-600">
            {appointment.status === "confirmed"
              ? "Paid online"
              : appointment.status === "in_person_paid"
                ? "Paid at clinic"
                : "Payment due at clinic"}
          </p>
          <p className="mt-2 inline-flex items-center gap-1 rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800">
            <Stethoscope aria-hidden="true" size={13} />
            {appointment.consultationStatus.replace("_", " ")}
          </p>
        </div>
      </div>
      {appointment.feedbackRating !== null && (
        <p className="mt-3 text-sm text-amber-700">Patient rating: {appointment.feedbackRating}/5</p>
      )}
      {(appointment.patientMedicalHistory || appointment.patientSymptoms) && (
        <div className="mt-4 grid gap-3 rounded-xl bg-slate-50 p-4 sm:grid-cols-2">
          {appointment.patientMedicalHistory && <div><h4 className="text-xs font-bold uppercase tracking-wide text-slate-500">Patient-provided medical history</h4><p className="mt-1 whitespace-pre-wrap text-sm text-slate-800">{appointment.patientMedicalHistory}</p></div>}
          {appointment.patientSymptoms && <div><h4 className="text-xs font-bold uppercase tracking-wide text-slate-500">Patient-reported symptoms</h4><p className="mt-1 whitespace-pre-wrap text-sm text-slate-800">{appointment.patientSymptoms}</p></div>}
        </div>
      )}
      {(appointment.consultationStatus === "in_progress" || appointment.consultationStatus === "completed") && (
        <div className="mt-4 grid gap-3 border-t border-slate-100 pt-4">
          <label className="block text-sm font-medium text-slate-700">Digital prescription<textarea value={prescriptionText} onChange={(event) => setPrescriptionText(event.target.value)} maxLength={5000} rows={3} className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2" placeholder="Medicine, dosage, and instructions" /></label>
          <label className="block text-sm font-medium text-slate-700">Consultation notes<textarea value={consultationNotesText} onChange={(event) => setConsultationNotesText(event.target.value)} maxLength={10000} rows={4} className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2" placeholder="Findings and follow-up instructions" /></label>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => onSaveRecord(appointment.id, prescriptionText, consultationNotesText)} disabled={busyAction === `${appointment.id}:clinical-record`} className="rounded-lg bg-teal-700 px-3 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50">{busyAction === `${appointment.id}:clinical-record` ? "Saving…" : "Save prescription & notes"}</button>
            {consultationNotesText.trim() && <button type="button" onClick={downloadNotes} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">Download consultation notes</button>}
          </div>
        </div>
      )}
      <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
        {pending && !appointment.attendanceStatus && (
          <>
            <button
              type="button"
              onClick={() => onAction(appointment.id, "attendance", "attended")}
              disabled={busyAction === `${appointment.id}:attendance`}
              className="rounded-lg border border-teal-200 px-3 py-2 text-sm font-semibold text-teal-800 hover:bg-teal-50 disabled:opacity-50"
            >
              Mark attended
            </button>
            <button
              type="button"
              onClick={() => onAction(appointment.id, "attendance", "no_show")}
              disabled={busyAction === `${appointment.id}:attendance`}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              Mark no-show
            </button>
          </>
        )}
        {pending && appointment.attendanceStatus !== "no_show" && (
          <button
            type="button"
            onClick={() => onAction(appointment.id, "progress", "in_progress")}
            disabled={busyAction === `${appointment.id}:progress`}
            className="rounded-lg bg-teal-700 px-3 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50"
          >
            Start consultation
          </button>
        )}
        {appointment.consultationStatus === "in_progress" && (
          <button
            type="button"
            onClick={() => onAction(appointment.id, "progress", "completed")}
            disabled={busyAction === `${appointment.id}:progress`}
            className="inline-flex items-center gap-2 rounded-lg bg-green-700 px-3 py-2 text-sm font-semibold text-white hover:bg-green-800 disabled:opacity-50"
          >
            <CheckCircle2 aria-hidden="true" size={16} />
            Complete consultation
          </button>
        )}
        {appointment.status === "in_person_unpaid" && (
          <button
            type="button"
            onClick={() => onAction(appointment.id, "payment")}
            disabled={busyAction === `${appointment.id}:payment`}
            className="rounded-lg border border-amber-300 px-3 py-2 text-sm font-semibold text-amber-900 hover:bg-amber-50 disabled:opacity-50"
          >
            Mark clinic payment received
          </button>
        )}
      </div>
      {appointment.attendanceStatus === "no_show" && (
        <p className="mt-3 text-sm font-medium text-slate-600">Attendance marked: no-show</p>
      )}
    </article>
  );
}
