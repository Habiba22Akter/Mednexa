"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { BadgeCheck, MapPin, Star } from "lucide-react";
import { apiRequest } from "@/lib/api";

interface FeaturedDoctor {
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
}

interface FeaturedResponse {
  success: boolean;
  data: FeaturedDoctor[];
}

export default function FeaturedDoctors() {
  const [doctors, setDoctors] = useState<FeaturedDoctor[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  function formatFee(doctor: FeaturedDoctor) {
    return new Intl.NumberFormat("en-BD", {
      style: "currency",
      currency: (doctor.currency ?? "BDT").toUpperCase(),
      maximumFractionDigits: 2,
    }).format(doctor.consultationFee);
  }

  useEffect(() => {
    let active = true;
    apiRequest<FeaturedResponse>("/v1/doctors/featured?limit=3")
      .then((response) => {
        if (!active) return;
        setDoctors(response.data);
        setStatus("ready");
      })
      .catch(() => {
        if (active) setStatus("error");
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <section className="mx-auto max-w-7xl px-5 py-16 sm:px-8 md:py-20" aria-labelledby="featured-doctors">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-bold uppercase tracking-[0.16em] text-teal-700">
            MongoDB featured list
          </p>
          <h2 id="featured-doctors" className="mt-2 text-3xl font-bold text-slate-950">
            Featured medical specialists
          </h2>
        </div>
        <Link href="/doctors" className="font-semibold text-teal-700 hover:text-teal-800">
          Browse all specialists
        </Link>
      </div>

      <p className="mt-3 text-sm text-slate-600">
        Sample profiles, fees, ratings, and availability are illustrative portfolio content.
      </p>

      {status === "loading" && (
        <p className="mt-8 rounded-xl bg-white p-8 text-center text-slate-600">Loading featured specialists…</p>
      )}
      {status === "error" && (
        <p role="status" className="mt-8 rounded-xl border border-amber-200 bg-amber-50 p-6 text-amber-900">
          Featured specialists could not be loaded. Please try again later.
        </p>
      )}
      {status === "ready" && doctors.length === 0 && (
        <p className="mt-8 rounded-xl border border-slate-200 bg-white p-8 text-center text-slate-600">
          No verified specialists are listed yet.
        </p>
      )}
      {status === "ready" && doctors.length > 0 && (
        <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {doctors.map((doctor) => (
            <article key={doctor.id} className="flex flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-start gap-4">
                <div className="relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full bg-teal-50 font-bold text-teal-800">
                  {doctor.profileImageUrl ? (
                    <Image src={doctor.profileImageUrl} alt="" fill unoptimized className="object-cover" />
                  ) : (
                    doctor.name.charAt(0).toUpperCase()
                  )}
                </div>
                <div className="min-w-0">
                  <p className="font-bold text-slate-900">{doctor.name}</p>
                  <p className="mt-1 text-sm text-teal-700">{doctor.department}</p>
                  {doctor.isVerified && !doctor.isDemo && (
                    <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800">
                      <BadgeCheck aria-hidden="true" size={14} /> Verified
                    </span>
                  )}
                  {doctor.isDemo && (
                    <span className="ml-2 mt-2 inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
                      Sample listing
                    </span>
                  )}
                </div>
              </div>
              <p className="mt-5 flex items-center gap-2 text-sm text-slate-600">
                <MapPin aria-hidden="true" size={16} /> {doctor.location}
              </p>
              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4">
                <span className="font-semibold text-slate-900">{formatFee(doctor)} / visit</span>
                {typeof doctor.rating === "number" && (
                  <span className="inline-flex items-center gap-1 text-sm text-slate-700">
                    <Star aria-hidden="true" size={15} className="fill-amber-400 text-amber-400" />
                    {doctor.rating.toFixed(1)}
                  </span>
                )}
              </div>
              <Link
                href={`/appointments/book?doctorId=${encodeURIComponent(doctor.id)}`}
                className="mt-5 rounded-lg bg-teal-700 px-4 py-2.5 text-center text-sm font-semibold text-white hover:bg-teal-800"
              >
                View available slots
              </Link>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
