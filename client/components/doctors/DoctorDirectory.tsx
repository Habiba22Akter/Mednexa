"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { BadgeCheck, Heart, MapPin, Star } from "lucide-react";
import { apiRequest } from "@/lib/api";
import { toast } from "sonner";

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

interface DoctorFilterOptionsResponse {
  success: boolean;
  data: { departments: string[]; locations: string[] };
}

type SortOption = "rating_desc" | "fee_asc" | "fee_desc" | "name_asc";

function buildDirectoryQuery(
  search: string,
  department: string,
  location: string,
  sortOption: SortOption,
) {
  const params = new URLSearchParams();
  if (search.trim()) params.set("search", search.trim());
  if (department) params.set("department", department);
  if (location) params.set("location", location);
  const [sortBy, sortOrder] =
    sortOption === "fee_asc"
      ? ["consultationFee", "asc"]
      : sortOption === "fee_desc"
        ? ["consultationFee", "desc"]
        : sortOption === "name_asc"
          ? ["name", "asc"]
          : ["rating", "desc"];
  params.set("sortBy", sortBy);
  params.set("sortOrder", sortOrder);
  return params.toString();
}

export default function DoctorDirectory({ initialQuery }: { initialQuery: string }) {
  const initialParams = new URLSearchParams(initialQuery);
  const [searchTerm, setSearchTerm] = useState(initialParams.get("search") ?? "");
  const [department, setDepartment] = useState(initialParams.get("department") ?? "");
  const [location, setLocation] = useState(initialParams.get("location") ?? "");
  const initialSortBy = initialParams.get("sortBy");
  const initialSortOrder = initialParams.get("sortOrder");
  const [sortOption, setSortOption] = useState<SortOption>(
    initialSortBy === "consultationFee" && initialSortOrder === "asc"
      ? "fee_asc"
      : initialSortBy === "consultationFee" && initialSortOrder === "desc"
        ? "fee_desc"
        : initialSortBy === "name"
          ? "name_asc"
          : "rating_desc",
  );
  const [query, setQuery] = useState(initialQuery);
  const [availableDepartments, setAvailableDepartments] = useState(departments);
  const [availableLocations, setAvailableLocations] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [totalPages, setTotalPages] = useState(0);
  const [totalDoctors, setTotalDoctors] = useState(0);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [errorMessage, setErrorMessage] = useState("");
  const [savedDoctorIds, setSavedDoctorIds] = useState<Set<string>>(new Set());
  const [savingDoctorId, setSavingDoctorId] = useState<string | null>(null);

  useEffect(() => {
    apiRequest<{ data: Doctor[] }>("/v1/saved-specialists/mine", { credentials: "include" })
      .then((response) => setSavedDoctorIds(new Set(response.data.map((doctor) => doctor.id))))
      .catch(() => undefined);
  }, []);

  async function toggleSavedDoctor(doctorId: string) {
    if (savingDoctorId) return;
    setSavingDoctorId(doctorId);
    const wasSaved = savedDoctorIds.has(doctorId);
    try {
      await apiRequest(`/v1/saved-specialists/mine${wasSaved ? `/${encodeURIComponent(doctorId)}` : ""}`, {
        method: wasSaved ? "DELETE" : "POST",
        credentials: "include",
        ...(!wasSaved ? { body: JSON.stringify({ doctorId }) } : {}),
      });
      setSavedDoctorIds((current) => {
        const next = new Set(current);
        if (wasSaved) next.delete(doctorId);
        else next.add(doctorId);
        return next;
      });
      toast.success(wasSaved ? "Specialist removed from saved list." : "Specialist saved to your list.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update saved specialists.");
    } finally {
      setSavingDoctorId(null);
    }
  }

  useEffect(() => {
    let active = true;
    apiRequest<DoctorFilterOptionsResponse>("/v1/doctors/filters")
      .then((response) => {
        if (!active) return;
        if (response.data.departments.length > 0) setAvailableDepartments(response.data.departments);
        setAvailableLocations(response.data.locations);
      })
      .catch(() => {
        // The directory still works with its built-in department options if this request fails.
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      setQuery(buildDirectoryQuery(searchTerm, department, location, sortOption));
      setPage(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [searchTerm, department, location, sortOption]);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams(query);
    params.set("page", String(page));
    params.set("limit", "9");
    if (!params.has("sortBy")) params.set("sortBy", "rating");
    if (!params.has("sortOrder")) params.set("sortOrder", "desc");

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

  function updateFilter(change: { department?: string; location?: string; sortOption?: SortOption }) {
    const nextDepartment = change.department ?? department;
    const nextLocation = change.location ?? location;
    const nextSortOption = change.sortOption ?? sortOption;
    if (change.department !== undefined) setDepartment(nextDepartment);
    if (change.location !== undefined) setLocation(nextLocation);
    if (change.sortOption !== undefined) setSortOption(nextSortOption);
    setQuery(buildDirectoryQuery(searchTerm, nextDepartment, nextLocation, nextSortOption));
    setPage(1);
    setStatus("loading");
    setErrorMessage("");
  }

  const visibleDoctors = doctors.filter((doctor) => {
    const normalizedSearch = searchTerm.trim().toLocaleLowerCase();
    return (
      (!department || doctor.department.toLocaleLowerCase() === department.toLocaleLowerCase()) &&
      (!location || doctor.location.toLocaleLowerCase().includes(location.toLocaleLowerCase())) &&
      (!normalizedSearch ||
        [doctor.name, doctor.department, doctor.location]
          .some((value) => value.toLocaleLowerCase().includes(normalizedSearch)))
    );
  });

  return (
    <>
      <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-3">
        <label className="sr-only" htmlFor="doctor-search">Search specialists</label>
        <input
          id="doctor-search"
          type="search"
          value={searchTerm}
          onChange={(event) => {
            setSearchTerm(event.target.value);
            setPage(1);
            setStatus("loading");
          }}
          placeholder="Search by specialist, department, or area"
          className="min-w-0 rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-100 sm:col-span-2 lg:col-span-3"
        />
        <label className="sr-only" htmlFor="department">Department</label>
        <select
          id="department"
          value={department}
          onChange={(event) => updateFilter({ department: event.target.value })}
          className="min-w-0 rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
        >
          <option value="">All departments</option>
          {availableDepartments.map((name) => <option key={name} value={name}>{name}</option>)}
        </select>
        <label className="sr-only" htmlFor="location">Location</label>
        <select
          id="location"
          value={location}
          onChange={(event) => updateFilter({ location: event.target.value })}
          className="min-w-0 rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
        >
          <option value="">All areas</option>
          {availableLocations.map((name) => <option key={name} value={name}>{name}</option>)}
        </select>
        <label className="sr-only" htmlFor="fee-sort">Sort specialists</label>
        <select
          id="fee-sort"
          value={sortOption}
          onChange={(event) => updateFilter({ sortOption: event.target.value as SortOption })}
          className="min-w-0 rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
        >
          <option value="rating_desc">Top rated</option>
          <option value="fee_asc">Fee: low to high</option>
          <option value="fee_desc">Fee: high to low</option>
          <option value="name_asc">Name: A to Z</option>
        </select>
        <p className="text-xs text-slate-500 sm:col-span-2 lg:col-span-3">Results update automatically when you change a filter.</p>
      </div>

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
        {status === "ready" && visibleDoctors.length === 0 && (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
            <h2 className="text-lg font-semibold text-slate-900">No specialists found</h2>
            <p className="mt-2 text-sm text-slate-600">
              Try different filters. New verified specialist listings will appear here.
            </p>
          </div>
        )}
        {status === "ready" && visibleDoctors.length > 0 && (
          <>
            <p className="mb-4 text-sm text-slate-600">
              Showing {visibleDoctors.length} of {totalDoctors} specialists
            </p>
            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {visibleDoctors.map((doctor, index) => (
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
                        {doctor.isDemo ? "Sample listing" : "Verified"}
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
                  <button
                    type="button"
                    disabled={savingDoctorId === doctor.id}
                    onClick={() => void toggleSavedDoctor(doctor.id)}
                    aria-pressed={savedDoctorIds.has(doctor.id)}
                    className="mt-3 inline-flex items-center justify-center gap-2 rounded-lg border border-teal-200 px-4 py-2.5 text-sm font-semibold text-teal-800 transition hover:bg-teal-50 disabled:opacity-60"
                  >
                    <Heart aria-hidden="true" size={16} className={savedDoctorIds.has(doctor.id) ? "fill-current" : ""} />
                    {savedDoctorIds.has(doctor.id) ? "Saved specialist" : "Save specialist"}
                  </button>
                  {doctor.isVerified ? (
                    <div className="mt-4 grid grid-cols-[auto_1fr] gap-2">
                      <Link
                        href={`/doctors/${encodeURIComponent(doctor.id)}`}
                        className="rounded-lg border border-teal-200 px-4 py-2.5 text-center text-sm font-semibold text-teal-800 hover:bg-teal-50"
                      >
                        Details
                      </Link>
                      <Link
                        href={`/appointments/book?doctorId=${encodeURIComponent(doctor.id)}`}
                        className="rounded-lg bg-teal-700 px-4 py-2.5 text-center text-sm font-semibold text-white hover:bg-teal-800"
                      >
                        View slots &amp; book
                      </Link>
                    </div>
                  ) : (
                    <p className="mt-4 rounded-lg bg-slate-50 px-4 py-2.5 text-center text-xs text-slate-600">
                      {doctor.isDemo ? "Sample listing" : "Booking is unavailable until this provider is verified."}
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
