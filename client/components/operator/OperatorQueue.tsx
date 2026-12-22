"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Clock3, RefreshCw, Stethoscope } from "lucide-react";
import { apiRequest } from "@/lib/api";

interface QueueAppointment {
  id: string;
  patient: { name: string; email: string | null; phoneNumber: string | null };
  startsAt: string | null;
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

interface DataResponse<T> {
  success: boolean;
  data: T;
}

function dhakaDateTime(value: string) {
  return new Intl.DateTimeFormat("en-BD", { timeZone: "Asia/Dhaka", dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}

function formatMoney(amount: number, currency: string) {
  return new Intl.NumberFormat("en", { style: "currency", currency: currency.toUpperCase() }).format(amount / 100);
}

export default function OperatorQueue() {
  const router = useRouter();
  const [appointments, setAppointments] = useState<QueueAppointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busyAction, setBusyAction] = useState("");
  const [error, setError] = useState("");

  const loadQueue = useCallback(async (refresh = false) => {
    if (refresh) setRefreshing(true);
    else setLoading(true);
    setError("");
    try {
      const response = await apiRequest<DataResponse<QueueAppointment[]>>("/v1/operators/me/appointments", { credentials: "include" });
      setAppointments(response.data);
    } catch (reason) {
      if (reason instanceof Error && reason.message.toLowerCase().includes("authentication")) {
        router.replace("/login?redirect=/dashboard/operator/queue");
        return;
      }
      setError(reason instanceof Error ? reason.message : "Could not load the patient queue.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [router]);

  useEffect(() => {
    const timer = window.setTimeout(() => void loadQueue(), 0);
    return () => window.clearTimeout(timer);
  }, [loadQueue]);

  async function updateAppointment(appointmentId: string, action: "attendance" | "progress" | "payment", value?: string) {
    const actionKey = `${appointmentId}:${action}`;
    setBusyAction(actionKey);
    setError("");
    try {
      const body = action === "attendance" ? { attendanceStatus: value } : action === "progress" ? { consultationStatus: value } : undefined;
      await apiRequest(`/v1/operators/me/appointments/${encodeURIComponent(appointmentId)}/${action}`, {
        method: "PATCH", credentials: "include", ...(body ? { body: JSON.stringify(body) } : {}),
      });
      await loadQueue(true);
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
        method: "PATCH", credentials: "include", body: JSON.stringify({ prescriptionText, consultationNotesText }),
      });
      await loadQueue(true);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not save the clinical record.");
    } finally {
      setBusyAction("");
    }
  }

  if (loading) return <p className="rounded-xl bg-white p-8 text-center text-slate-600">Loading patient queue…</p>;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-600">{appointments.length} scheduled appointments</p>
        <button type="button" onClick={() => void loadQueue(true)} disabled={refreshing} className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">
          <RefreshCw aria-hidden="true" size={15} className={refreshing ? "animate-spin" : ""} /> Refresh queue
        </button>
      </div>
      {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</p>}
      <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-950">Optional medical history and symptoms are patient-provided for this appointment. Keep consultation notes and prescriptions relevant to the visit.</p>
      {appointments.length ? appointments.map((appointment) => (
        <QueueCard key={appointment.id} appointment={appointment} busyAction={busyAction} onAction={updateAppointment} onSaveRecord={saveClinicalRecord} />
      )) : <p className="rounded-xl border border-slate-200 bg-white p-6 text-center text-slate-600">Scheduled patient appointments will appear here.</p>}
    </div>
  );
}

function QueueCard({ appointment, busyAction, onAction, onSaveRecord }: {
  appointment: QueueAppointment;
  busyAction: string;
  onAction: (id: string, action: "attendance" | "progress" | "payment", value?: string) => void;
  onSaveRecord: (id: string, prescriptionText: string, consultationNotesText: string) => void;
}) {
  const pending = appointment.consultationStatus === "pending";
  const [prescriptionText, setPrescriptionText] = useState(appointment.prescriptionText);
  const [consultationNotesText, setConsultationNotesText] = useState(appointment.consultationNotesText);
  function downloadText(title: string, text: string) {
    const content = `${title}\nPatient: ${appointment.patient.name}\nAppointment: ${appointment.startsAt ? dhakaDateTime(appointment.startsAt) : "Unavailable"}\n\n${text}`;
    const url = URL.createObjectURL(new Blob([content], { type: "text/plain;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${title.toLowerCase().replaceAll(" ", "-")}-${appointment.id}.txt`;
    anchor.click();
    URL.revokeObjectURL(url);
  }
  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-950">{appointment.patient.name}</h2>
          <p className="mt-1 text-sm text-slate-600">{appointment.patient.email ?? "No email"}{appointment.patient.phoneNumber ? ` · ${appointment.patient.phoneNumber}` : ""}</p>
          <p className="mt-2 flex items-center gap-2 text-sm text-slate-600"><Clock3 aria-hidden="true" size={15} />{appointment.startsAt ? dhakaDateTime(appointment.startsAt) : "Appointment time unavailable"} · {appointment.mode === "online" ? "Online" : "In-person"}</p>
        </div>
        <div className="text-right">
          <p className="font-semibold text-slate-900">{formatMoney(appointment.amount, appointment.currency)}</p>
          <p className="mt-1 text-xs text-slate-600">{appointment.status === "confirmed" ? "Paid online" : appointment.status === "in_person_paid" ? "Paid at clinic" : "Payment due at clinic"}</p>
          <p className="mt-2 inline-flex items-center gap-1 rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold capitalize text-teal-800"><Stethoscope aria-hidden="true" size={13} />{appointment.consultationStatus.replace("_", " ")}</p>
        </div>
      </div>
      {appointment.feedbackRating !== null && <p className="mt-3 text-sm text-amber-700">Patient rating: {appointment.feedbackRating}/5</p>}
      {(appointment.patientMedicalHistory || appointment.patientSymptoms) && <div className="mt-4 grid gap-3 rounded-xl bg-slate-50 p-4 sm:grid-cols-2">
        {appointment.patientMedicalHistory && <div><h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">Patient-provided medical history</h3><p className="mt-1 whitespace-pre-wrap text-sm text-slate-800">{appointment.patientMedicalHistory}</p></div>}
        {appointment.patientSymptoms && <div><h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">Patient-reported symptoms</h3><p className="mt-1 whitespace-pre-wrap text-sm text-slate-800">{appointment.patientSymptoms}</p></div>}
      </div>}
      {(appointment.consultationStatus === "in_progress" || appointment.consultationStatus === "completed") && <div className="mt-4 grid gap-3 border-t border-slate-100 pt-4">
        <label className="block text-sm font-medium text-slate-700">Digital prescription<textarea value={prescriptionText} onChange={(event) => setPrescriptionText(event.target.value)} maxLength={5000} rows={3} className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2" placeholder="Medicine, dosage, and instructions" /></label>
        <label className="block text-sm font-medium text-slate-700">Consultation notes<textarea value={consultationNotesText} onChange={(event) => setConsultationNotesText(event.target.value)} maxLength={10000} rows={4} className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2" placeholder="Findings and follow-up instructions" /></label>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => onSaveRecord(appointment.id, prescriptionText, consultationNotesText)} disabled={busyAction === `${appointment.id}:clinical-record`} className="rounded-lg bg-teal-700 px-3 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50">{busyAction === `${appointment.id}:clinical-record` ? "Saving…" : "Save prescription & notes"}</button>
          {prescriptionText.trim() && <button type="button" onClick={() => downloadText("Prescription", prescriptionText)} className="rounded-lg border border-teal-200 px-3 py-2 text-sm font-semibold text-teal-800 hover:bg-teal-50">Download prescription</button>}
          {consultationNotesText.trim() && <button type="button" onClick={() => downloadText("Consultation notes", consultationNotesText)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">Download consultation notes</button>}
        </div>
      </div>}
      <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
        {pending && !appointment.attendanceStatus && <>
          <button type="button" onClick={() => onAction(appointment.id, "attendance", "attended")} disabled={busyAction === `${appointment.id}:attendance`} className="rounded-lg border border-teal-200 px-3 py-2 text-sm font-semibold text-teal-800 hover:bg-teal-50 disabled:opacity-50">Mark attended</button>
          <button type="button" onClick={() => onAction(appointment.id, "attendance", "no_show")} disabled={busyAction === `${appointment.id}:attendance`} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">Mark no-show</button>
        </>}
        {pending && appointment.attendanceStatus !== "no_show" && <button type="button" onClick={() => onAction(appointment.id, "progress", "in_progress")} disabled={busyAction === `${appointment.id}:progress`} className="rounded-lg bg-teal-700 px-3 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50">Start consultation</button>}
        {appointment.consultationStatus === "in_progress" && <button type="button" onClick={() => onAction(appointment.id, "progress", "completed")} disabled={busyAction === `${appointment.id}:progress`} className="inline-flex items-center gap-2 rounded-lg bg-green-700 px-3 py-2 text-sm font-semibold text-white hover:bg-green-800 disabled:opacity-50"><CheckCircle2 aria-hidden="true" size={16} />Complete consultation</button>}
        {appointment.status === "in_person_unpaid" && <button type="button" onClick={() => onAction(appointment.id, "payment")} disabled={busyAction === `${appointment.id}:payment`} className="rounded-lg border border-amber-300 px-3 py-2 text-sm font-semibold text-amber-900 hover:bg-amber-50 disabled:opacity-50">Mark clinic payment received</button>}
      </div>
      {appointment.attendanceStatus === "no_show" && <p className="mt-3 text-sm font-medium text-slate-600">Attendance marked: no-show</p>}
    </article>
  );
}
