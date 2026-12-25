"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { BadgeCheck, CalendarClock, MapPin, Star } from "lucide-react";
import { apiRequest } from "@/lib/api";

interface Doctor {
  id: string;
  name: string;
  department: string;
  location: string;
  consultationFee: number;
  currency?: string;
  rating?: number;
  isVerified: boolean;
  isDemo?: boolean;
  profileImageUrl?: string;
  clinicAffiliation?: string;
  registrationNumber?: string;
}

interface AvailabilitySlot {
  id: string;
  startsAt: string;
  endsAt: string;
  isDemo: boolean;
  consultationFee: number | null;
  currency: string;
  mode: "online" | "in_person";
}

interface BookingUser {
  role: string;
}

interface PageData {
  doctor: Doctor;
  slots: AvailabilitySlot[];
  checkoutEnabled: boolean;
  user: BookingUser | null;
}

interface CheckoutResponse {
  checkoutUrl?: string;
  paymentRequired: boolean;
}

function formatDhakaTime(value: string) {
  return new Intl.DateTimeFormat("en-BD", {
    timeZone: "Asia/Dhaka",
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export default function BookingFlow() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const doctorId = searchParams.get("doctorId") ?? "";
  const paymentCancelled = searchParams.get("payment") === "cancelled";
  const [pageData, setPageData] = useState<PageData | null>(null);
  const [selectedSlot, setSelectedSlot] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [medicalHistory, setMedicalHistory] = useState("");
  const [symptoms, setSymptoms] = useState("");

  useEffect(() => {
    let active = true;
    if (!doctorId) return () => { active = false; };

    Promise.all([
      apiRequest<{ data: Doctor }>(`/v1/doctors/${encodeURIComponent(doctorId)}`),
      apiRequest<{ data: AvailabilitySlot[] }>(
        `/v1/availability?doctorId=${encodeURIComponent(doctorId)}`,
      ),
      apiRequest<{ checkoutEnabled: boolean }>("/v1/payments/status"),
      apiRequest<{ authenticated: boolean; user: BookingUser | null }>("/v1/auth/me", {
        credentials: "include",
      }),
    ])
      .then(([doctorResponse, availabilityResponse, paymentResponse, sessionResponse]) => {
        if (!active) return;
        const data = {
          doctor: doctorResponse.data,
          slots: availabilityResponse.data,
          checkoutEnabled: paymentResponse.checkoutEnabled,
          user: sessionResponse.authenticated ? sessionResponse.user : null,
        };
        setPageData(data);
        setSelectedSlot(data.slots[0]?.id ?? "");
      })
      .catch((error: unknown) => {
        if (active) {
          setErrorMessage(error instanceof Error ? error.message : "Could not load booking details.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [doctorId]);

  async function startCheckout(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!pageData?.user) {
      const redirect = encodeURIComponent(`/appointments/book?doctorId=${doctorId}`);
      router.push(`/login?redirect=${redirect}`);
      return;
    }
    if (pageData.user.role !== "patient") {
      setErrorMessage("Appointment booking is available to patient accounts.");
      return;
    }
    if (!selectedSlot) {
      setErrorMessage("Choose an available appointment time.");
      return;
    }

    setSubmitting(true);
    setErrorMessage("");
    try {
      const response = await apiRequest<CheckoutResponse>("/v1/appointments", {
        method: "POST",
        credentials: "include",
        body: JSON.stringify({ slotId: selectedSlot, medicalHistory, symptoms }),
      });
      if (response.paymentRequired && response.checkoutUrl) {
        window.location.assign(response.checkoutUrl);
        return;
      }
      router.push("/dashboard/patient");
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Could not start checkout.");
      setSubmitting(false);
    }
  }

  if (!doctorId) {
    return <p role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-6 text-red-800">A specialist must be selected before booking.</p>;
  }
  if (loading) {
    return <p className="rounded-2xl bg-white p-8 text-center text-slate-600">Loading booking details…</p>;
  }
  if (errorMessage && !pageData) {
    return <p role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-6 text-red-800">{errorMessage}</p>;
  }
  if (!pageData) return null;

  const { doctor, slots, checkoutEnabled, user } = pageData;
  const chosenSlot = slots.find((slot) => slot.id === selectedSlot);
  const canBookSelectedSlot =
    chosenSlot?.mode === "in_person" || checkoutEnabled;
  return (
    <div className="grid gap-6">
      <p className="rounded-lg border border-slate-200 bg-white px-4 py-3 text-xs leading-5 text-slate-600 lg:col-span-2">
        Portfolio preview: provider details and appointment times shown here are illustrative.
      </p>
      <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-wrap items-start gap-5">
          <div className="relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full bg-teal-50 text-xl font-bold text-teal-800">
            {doctor.profileImageUrl ? (
              <Image src={doctor.profileImageUrl} alt="" fill unoptimized className="object-cover" />
            ) : doctor.name.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="text-2xl font-bold text-slate-950">{doctor.name}</h2>
            <p className="mt-1 font-medium text-teal-700">{doctor.department}</p>
            {doctor.isVerified && !doctor.isDemo && (
              <span className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                <BadgeCheck aria-hidden="true" size={14} /> Verified
              </span>
            )}
          </div>
        </div>
        <dl className="mt-6 grid gap-4 border-t border-slate-100 pt-5 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Location</dt>
            <dd className="mt-1 flex items-center gap-2 text-sm font-medium text-slate-800"><MapPin aria-hidden="true" size={16} className="shrink-0 text-teal-700" />{doctor.location}</dd>
          </div>
          {typeof doctor.rating === "number" && <div>
            <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Patient rating</dt>
            <dd className="mt-1 flex items-center gap-2 text-sm font-medium text-slate-800"><Star aria-hidden="true" size={16} className="fill-amber-400 text-amber-400" />{doctor.rating.toFixed(1)} / 5</dd>
          </div>}
          {doctor.clinicAffiliation && <div><dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Clinic</dt><dd className="mt-1 text-sm font-medium text-slate-800">{doctor.clinicAffiliation}</dd></div>}
          {doctor.registrationNumber && <div><dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Registration number</dt><dd className="mt-1 text-sm font-medium text-slate-800">{doctor.registrationNumber}</dd></div>}
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Consultation fee</dt>
            <dd className="mt-1 text-lg font-bold text-slate-900">{new Intl.NumberFormat("en-BD", {
              style: "currency",
              currency: (doctor.currency ?? "BDT").toUpperCase(),
              maximumFractionDigits: 2,
            }).format(doctor.consultationFee)} <span className="text-sm font-normal text-slate-500">/ consultation</span></dd>
          </div>
        </dl>
        {doctor.isDemo && <p className="mt-5 rounded-lg bg-slate-50 px-4 py-3 text-sm text-slate-600">Sample specialist profile. Provider details and availability are illustrative.</p>}
      </article>

      <form onSubmit={startCheckout} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <h2 className="flex items-center gap-2 text-xl font-bold text-slate-950">
          <CalendarClock aria-hidden="true" className="text-teal-700" size={22} />
          Choose an available time
        </h2>
        <p className="mt-2 text-sm text-slate-600">Times are shown in Asia/Dhaka.</p>
        {paymentCancelled && (
          <p className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
            Checkout was cancelled. Your appointment was not confirmed.
          </p>
        )}
        {slots.length === 0 ? (
          <p className="mt-6 rounded-xl bg-slate-50 p-5 text-sm text-slate-600">
            No available slots are listed. Try another specialist or check back later.
          </p>
        ) : (
          <fieldset className="mt-5 space-y-3">
            <legend className="sr-only">Available appointment times</legend>
            {slots.map((slot) => (
              <label key={slot.id} className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-4 hover:border-teal-400">
                <input
                  type="radio"
                  name="slot"
                  value={slot.id}
                  checked={selectedSlot === slot.id}
                  onChange={() => setSelectedSlot(slot.id)}
                  className="mt-1 accent-teal-700"
                />
                <span className="text-sm font-medium text-slate-800">
                  {formatDhakaTime(slot.startsAt)}
                  <span className="mt-1 block text-xs font-normal text-slate-600">
                    {slot.mode === "in_person" ? "In-person · pay at clinic" : "Online · pay securely"}
                    {" · "}
                    {new Intl.NumberFormat("en-BD", {
                      style: "currency",
                      currency: slot.currency.toUpperCase(),
                    }).format((slot.consultationFee ?? doctor.consultationFee))}
                  </span>
                </span>
              </label>
            ))}
          </fieldset>
        )}
        {user?.role === "patient" && (
          <fieldset className="mt-5 space-y-3 rounded-xl border border-slate-200 p-4">
            <legend className="px-1 text-sm font-semibold text-slate-900">Optional information for the specialist</legend>
            <p className="text-xs leading-5 text-slate-600">Only the operator linked to this specialist can view these details. Share only information relevant to this appointment.</p>
            <label className="block text-sm font-medium text-slate-700">
              Relevant medical history
              <textarea value={medicalHistory} onChange={(event) => setMedicalHistory(event.target.value)} maxLength={5000} rows={3} className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900" placeholder="Conditions, allergies, or medicines the specialist should know about" />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              Current symptoms
              <textarea value={symptoms} onChange={(event) => setSymptoms(event.target.value)} maxLength={5000} rows={3} className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900" placeholder="Describe what you would like to discuss" />
            </label>
          </fieldset>
        )}
        {user && user.role !== "patient" && (
          <p className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
            Sign in with a patient account to book an appointment.
          </p>
        )}
        {chosenSlot?.mode === "online" && !checkoutEnabled && (
          <p className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm leading-6 text-amber-950">
            Online payment is unavailable until an eligible Stripe account, supported currency,
            API keys, and webhook are configured. Choose an in-person slot to pay at the clinic.
          </p>
        )}
        {errorMessage && <p role="alert" className="mt-4 text-sm text-red-700">{errorMessage}</p>}
        <button
          type="submit"
          disabled={
            slots.length === 0 ||
            submitting ||
            (Boolean(user) && (!canBookSelectedSlot || user?.role !== "patient"))
          }
          className="mt-5 w-full rounded-lg bg-teal-700 px-5 py-3 font-semibold text-white hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {submitting
            ? chosenSlot?.mode === "in_person" ? "Booking appointment…" : "Opening secure checkout…"
            : user
              ? chosenSlot?.mode === "in_person" ? "Book and pay at clinic" : "Book and pay online"
              : "Sign in to continue"}
        </button>
        <Link href="/contact" className="mt-4 block text-center text-sm font-semibold text-teal-700 hover:text-teal-800">
          Need help? Contact support
        </Link>
      </form>
    </div>
  );
}
