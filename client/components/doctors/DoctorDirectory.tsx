"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { BadgeCheck, MapPin, Search, Star } from "lucide-react";
import { apiRequest } from "@/lib/api";

interface Doctor {
  id: string;
  name: string;
  department: string;
  location: string;
  consultationFee: number;
  currency?: string;
  rating?: number;
  isVerified?: boolean;
  isDemo?: boolean;
  profileImageUrl?: string;
}

const departments = [
  "Cardiology",
  "Neurology",
  "Pediatrics",
  "Dermatology",
  "Orthopedics",
  "General Medicine",
];

interface DoctorsResponse {
  success: boolean;
  data: Doctor[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export default function DoctorDirectory({ initialQuery }: { initialQuery: string }) {
  const initialParams = new URLSearchParams(initialQuery);
  const [department, setDepartment] = useState(initialParams.get("department") ?? "");
  const [location, setLocation] = useState(initialParams.get("location") ?? "");
  const [minFee, setMinFee] = useState(initialParams.get("minFee") ?? "");
  const [maxFee, setMaxFee] = useState(initialParams.get("maxFee") ?? "");
  const [query, setQuery] = useState(initialQuery);
  const [page, setPage] = useState(1);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [totalPages, setTotalPages] = useState(0);
  const [totalDoctors, setTotalDoctors] = useState(0);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams(query);
    params.set("page", String(page));
    params.set("limit", "9");
    params.set("sortBy", "rating");
    params.set("sortOrder", "desc");

    apiRequest<DoctorsResponse>(`/v1/doctors?${params.toString()}`)
      .then((response) => {
        if (!active) return;
        setDoctors(response.data);
        setTotalPages(response.pagination.totalPages);
        setTotalDoctors(response.pagination.total);
        setStatus("ready");
      })
      .catch((error: unknown) => {
        if (!active) return;
        setErrorMessage(
          error instanceof Error ? error.message : "Could not load specialists.",
        );
        setStatus("error");
      });

    return () => {
      active = false;
    };
  }, [page, query]);

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const params = new URLSearchParams();
    if (department.trim()) params.set("department", department.trim());
    if (location.trim()) params.set("location", location.trim());
    if (minFee) params.set("minFee", minFee);
    if (maxFee) params.set("maxFee", maxFee);
    setPage(1);
    setStatus("loading");
    setErrorMessage("");
    setQuery(params.toString());
  }

  return (
    <>
      <form
        onSubmit={handleSearch}
        className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-[1.3fr_1.2fr_1fr_1fr_auto]"
      >
        <label className="sr-only" htmlFor="department">Department</label>
        <input
          id="department"
          list="doctor-departments"
          value={department}
          onChange={(event) => setDepartment(event.target.value)}
          placeholder="All departments"
          className="min-w-0 rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
        />
        <datalist id="doctor-departments">
          {departments.map((name) => <option key={name} value={name} />)}
        </datalist>
        <label className="sr-only" htmlFor="location">Location</label>
        <input
          id="location"
          value={location}
          onChange={(event) => setLocation(event.target.value)}
          placeholder="City or location"
          className="min-w-0 rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
        />
        <label className="sr-only" htmlFor="min-fee">Minimum consultation fee</label>
        <input
          id="min-fee"
          type="number"
          min="0"
          value={minFee}
          onChange={(event) => setMinFee(event.target.value)}
          placeholder="Min fee"
          className="min-w-0 rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
        />
        <label className="sr-only" htmlFor="max-fee">Maximum consultation fee</label>
        <input
          id="max-fee"
          type="number"
          min="0"
          value={maxFee}
          onChange={(event) => setMaxFee(event.target.value)}
          placeholder="Max fee"
          className="min-w-0 rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
        />
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-teal-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-teal-800"
        >
          <Search aria-hidden="true" size={17} />
          Search
        </button>
      </form>

      <section aria-live="polite" className="mt-8">
        {status === "loading" && (
          <p className="rounded-xl bg-white p-8 text-center text-slate-600">
            Loading specialists…
          </p>
        )}
        {status === "error" && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center">
            <p className="font-semibold text-red-800">Could not load specialists</p>
            <p className="mt-2 text-sm text-red-700">{errorMessage}</p>
            <p className="mt-1 text-sm text-red-700">
              Check that the backend is running and try your search again.
            </p>
          </div>
        )}
        {status === "ready" && doctors.length === 0 && (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
            <h2 className="text-lg font-semibold text-slate-900">No specialists found</h2>
            <p className="mt-2 text-sm text-slate-600">
              Try different filters. New verified specialist listings will appear here.
            </p>
          </div>
        )}
        {status === "ready" && doctors.length > 0 && (
          <>
            <p className="mb-4 text-sm text-slate-600">
              Showing {doctors.length} of {totalDoctors} specialists
            </p>
            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {doctors.map((doctor, index) => (
                <article
                  key={doctor.id || `${doctor.name}-${doctor.department}-${index}`}
                  className="flex min-h-56 flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
                >
                  <p className="text-sm font-semibold text-teal-700">{doctor.department}</p>
                  <h2 className="mt-2 text-xl font-bold text-slate-900">{doctor.name}</h2>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {doctor.isVerified && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800">
                        <BadgeCheck aria-hidden="true" size={14} />
                        {doctor.isDemo ? "Demo verified" : "Verified"}
                      </span>
                    )}
                    {doctor.isDemo && (
                      <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
                        Demo profile
                      </span>
                    )}
                  </div>
                  <p className="mt-3 flex items-center gap-2 text-sm text-slate-600">
                    <MapPin aria-hidden="true" size={16} />
                    {doctor.location}
                  </p>
                  <div className="mt-auto flex items-center justify-between border-t border-slate-100 pt-4">
                    <p className="font-semibold text-slate-900">
                      {new Intl.NumberFormat("en-BD", {
                        style: "currency",
                        currency: (doctor.currency ?? "BDT").toUpperCase(),
                        maximumFractionDigits: 2,
                      }).format(doctor.consultationFee)}
                      <span className="ml-1 text-xs font-normal text-slate-500">/ visit</span>
                    </p>
                    {typeof doctor.rating === "number" && (
                      <span className="flex items-center gap-1 text-sm text-slate-700">
                        <Star aria-hidden="true" size={15} className="fill-amber-400 text-amber-400" />
                        {doctor.rating.toFixed(1)}
                      </span>
                    )}
                  </div>
                  {doctor.isVerified ? (
                    <Link
                      href={`/appointments/book?doctorId=${encodeURIComponent(doctor.id)}`}
                      className="mt-4 rounded-lg bg-teal-700 px-4 py-2.5 text-center text-sm font-semibold text-white hover:bg-teal-800"
                    >
                      View slots &amp; book
                    </Link>
                  ) : (
                    <p className="mt-4 rounded-lg bg-slate-50 px-4 py-2.5 text-center text-xs text-slate-600">
                      {doctor.isDemo ? "Demo profile" : "Booking is unavailable until this provider is verified."}
                    </p>
                  )}
                </article>
              ))}
            </div>
            {totalPages > 1 && (
              <div className="mt-8 flex items-center justify-center gap-4">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => {
                    setStatus("loading");
                    setPage((current) => current - 1);
                  }}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 disabled:opacity-40"
                >
                  Previous
                </button>
                <span className="text-sm text-slate-600">
                  Page {page} of {totalPages}
                </span>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => {
                    setStatus("loading");
                    setPage((current) => current + 1);
                  }}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </section>

      <p className="mt-10 text-center text-sm text-slate-500">
        Need help choosing a specialty?{" "}
        <Link className="font-semibold text-teal-700 hover:text-teal-800" href="/clinics-departments">
          Browse departments
        </Link>
      </p>
    </>
  );
}
