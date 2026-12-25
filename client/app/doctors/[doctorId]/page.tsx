"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, BadgeCheck, MapPin, Star } from "lucide-react";
import { apiRequest } from "@/lib/api";

interface DoctorProfile {
  id: string;
  name: string;
  department: string;
  location: string;
  clinicAffiliation?: string;
  consultationFee: number;
  currency?: string;
  rating?: number;
  isVerified?: boolean;
  isDemo?: boolean;
  profileImageUrl?: string;
  registrationNumber?: string;
}

export default function DoctorProfilePage({ params }: { params: Promise<{ doctorId: string }> }) {
  const [doctorId, setDoctorId] = useState("");
  const [doctor, setDoctor] = useState<DoctorProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    void params.then(({ doctorId: id }) => {
      if (!active) return;
      setDoctorId(id);
      return apiRequest<{ data: DoctorProfile }>(`/v1/doctors/${encodeURIComponent(id)}`)
        .then((response) => { if (active) setDoctor(response.data); })
        .catch((reason: unknown) => { if (active) setError(reason instanceof Error ? reason.message : "Could not load this specialist."); })
        .finally(() => { if (active) setLoading(false); });
    });
    return () => { active = false; };
  }, [params]);

  return (
    <main className="min-h-[60vh] bg-slate-50">
      <section className="mx-auto max-w-4xl px-5 py-12 sm:px-8 md:py-16">
        <Link href="/doctors" className="inline-flex items-center gap-2 text-sm font-semibold text-teal-800 hover:text-teal-900">
          <ArrowLeft aria-hidden="true" size={16} /> All specialists
        </Link>
        {loading ? (
          <p className="mt-6 rounded-2xl bg-white p-8 text-center text-slate-600">Loading specialist details…</p>
        ) : error || !doctor ? (
          <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-8 text-center">
            <h1 className="text-2xl font-bold text-slate-950">Specialist not found</h1>
            <p className="mt-2 text-slate-600">{error || "This specialist profile is unavailable."}</p>
          </div>
        ) : (
          <article className="mt-6 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
            <div className="h-2 bg-teal-700" />
            <div className="p-6 sm:p-9">
              <div className="flex flex-wrap items-start gap-5">
                {doctor.profileImageUrl ? (
                  <img src={doctor.profileImageUrl} alt={doctor.name} className="h-24 w-24 rounded-2xl object-cover" />
                ) : (
                  <div aria-hidden="true" className="flex h-24 w-24 items-center justify-center rounded-2xl bg-teal-50 text-3xl font-bold text-teal-800">{doctor.name.slice(0, 1).toUpperCase()}</div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="text-3xl font-bold tracking-tight text-slate-950">{doctor.name}</h1>
                    {doctor.isVerified && <BadgeCheck aria-label="Verified specialist" className="text-teal-700" size={21} />}
                  </div>
                  <p className="mt-2 text-lg font-medium text-teal-800">{doctor.department}</p>
                  <p className="mt-3 flex items-center gap-2 text-slate-600"><MapPin aria-hidden="true" size={17} />{doctor.location}</p>
                  {typeof doctor.rating === "number" && <p className="mt-2 flex items-center gap-2 text-sm text-slate-700"><Star aria-hidden="true" size={16} className="fill-amber-400 text-amber-400" />{doctor.rating.toFixed(1)} rating</p>}
                </div>
              </div>
              <dl className="mt-8 divide-y divide-slate-100 border-y border-slate-100">
                <ProfileRow label="Specialty" value={doctor.department} />
                <ProfileRow label="Location" value={doctor.location} />
                {doctor.clinicAffiliation && <ProfileRow label="Clinic" value={doctor.clinicAffiliation} />}
                {doctor.registrationNumber && <ProfileRow label="Registration number" value={doctor.registrationNumber} />}
                <ProfileRow label="Consultation fee" value={new Intl.NumberFormat("en-BD", { style: "currency", currency: (doctor.currency ?? "BDT").toUpperCase() }).format(doctor.consultationFee)} />
                {doctor.isDemo && <ProfileRow label="Profile note" value="Sample specialist profile" />}
              </dl>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link href={`/appointments/book?doctorId=${encodeURIComponent(doctor.id || doctorId)}`} className="rounded-lg bg-teal-700 px-5 py-3 text-sm font-semibold text-white hover:bg-teal-800">View slots &amp; book</Link>
                <Link href="/appointments" className="rounded-lg border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50">My appointments</Link>
              </div>
            </div>
          </article>
        )}
      </section>
    </main>
  );
}

function ProfileRow({ label, value }: { label: string; value: string }) {
  return <div className="grid gap-1 py-3 sm:grid-cols-[180px_1fr] sm:gap-4"><dt className="text-sm text-slate-500">{label}</dt><dd className="text-sm font-medium text-slate-800">{value}</dd></div>;
}
