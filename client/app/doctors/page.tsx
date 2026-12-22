import { Suspense } from "react";
import type { Metadata } from "next";
import DoctorDirectory from "@/components/doctors/DoctorDirectory";

export const metadata: Metadata = {
  title: "Find Specialists",
  description: "Search Mednexa specialists by department, location, and consultation fee.",
};

type DoctorsPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

async function DoctorSearchSection({ searchParams }: DoctorsPageProps) {
  const params = await searchParams;
  const initialParams = new URLSearchParams();
  for (const key of ["search", "department", "location", "minFee", "maxFee", "sortBy", "sortOrder"]) {
    const value = params[key];
    if (typeof value === "string" && value.trim()) {
      initialParams.set(key, value);
    }
  }

  const initialQuery = initialParams.toString();
  return <DoctorDirectory key={initialQuery} initialQuery={initialQuery} />;
}

export default function DoctorsPage({ searchParams }: DoctorsPageProps) {
  return (
    <main className="bg-slate-50">
      <section className="mx-auto max-w-7xl px-5 py-12 sm:px-8 md:py-16">
        <p className="text-sm font-bold uppercase tracking-[0.16em] text-teal-700">
          Specialist directory
        </p>
        <h1 className="mt-3 text-4xl font-bold tracking-tight text-slate-950">
          Find the right specialist
        </h1>
        <p className="mt-4 max-w-2xl leading-7 text-slate-600">
          Search available doctor listings by specialty, location, and consultation fee.
        </p>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
          Sample provider profiles, fees, ratings, and availability are illustrative portfolio content.
        </p>
        <div className="mt-8">
          <Suspense
            fallback={
              <p className="rounded-xl bg-white p-8 text-center text-slate-600">
                Preparing specialist search…
              </p>
            }
          >
            <DoctorSearchSection searchParams={searchParams} />
          </Suspense>
        </div>
      </section>
    </main>
  );
}
