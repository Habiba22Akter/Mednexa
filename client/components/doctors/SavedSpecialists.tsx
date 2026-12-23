"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Heart, MapPin, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { apiRequest } from "@/lib/api";

interface Doctor {
  id: string;
  name: string;
  department: string;
  location: string;
  consultationFee: number;
  currency?: string;
}

export default function SavedSpecialists() {
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    apiRequest<{ data: Doctor[] }>("/v1/saved-specialists/mine", { credentials: "include" })
      .then((response) => {
        if (!active) return;
        setDoctors(response.data);
        setError("");
      })
      .catch((cause: unknown) => {
        if (active) setError(cause instanceof Error ? cause.message : "Could not load your saved specialists.");
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  async function removeDoctor(id: string) {
    try {
      await apiRequest(`/v1/saved-specialists/mine/${encodeURIComponent(id)}`, {
        method: "DELETE",
        credentials: "include",
      });
      setDoctors((current) => current.filter((doctor) => doctor.id !== id));
      toast.success("Specialist removed from your saved list.");
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "Could not remove specialist.");
    }
  }

  if (loading) return <p className="rounded-2xl bg-white p-8 text-center text-slate-600">Loading saved specialists…</p>;
  if (error) return <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-amber-900">{error} <Link className="font-semibold underline" href="/login">Sign in</Link>.</div>;
  if (doctors.length === 0) return (
    <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
      <Heart aria-hidden="true" className="mx-auto text-teal-700" />
      <p className="mt-3 text-slate-700">You have not saved any specialists yet.</p>
      <Link className="mt-4 inline-block rounded-lg bg-teal-700 px-5 py-3 font-semibold text-white hover:bg-teal-800" href="/doctors">Find specialists</Link>
    </div>
  );

  return (
    <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
      {doctors.map((doctor) => (
        <article key={doctor.id} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <p className="text-sm font-semibold text-teal-700">{doctor.department}</p>
          <h2 className="mt-2 text-xl font-bold text-slate-900">{doctor.name}</h2>
          <p className="mt-3 flex items-center gap-2 text-sm text-slate-600"><MapPin aria-hidden="true" size={16} />{doctor.location}</p>
          <p className="mt-4 font-semibold text-slate-900">{new Intl.NumberFormat("en-BD", { style: "currency", currency: (doctor.currency ?? "BDT").toUpperCase() }).format(doctor.consultationFee)} <span className="text-xs font-normal text-slate-500">/ visit</span></p>
          <div className="mt-5 flex gap-2">
            <Link className="flex-1 rounded-lg bg-teal-700 px-4 py-2.5 text-center text-sm font-semibold text-white hover:bg-teal-800" href={`/appointments/book?doctorId=${encodeURIComponent(doctor.id)}`}>View slots &amp; book</Link>
            <button type="button" onClick={() => void removeDoctor(doctor.id)} aria-label={`Remove ${doctor.name} from saved specialists`} className="rounded-lg border border-red-200 px-3 text-red-700 hover:bg-red-50"><Trash2 aria-hidden="true" size={17} /></button>
          </div>
        </article>
      ))}
    </div>
  );
}
