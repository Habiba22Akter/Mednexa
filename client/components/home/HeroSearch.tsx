"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Search } from "lucide-react";

export default function HeroSearch() {
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const [specialty, setSpecialty] = useState("");
  const [city, setCity] = useState("");

  function searchSpecialists(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const params = new URLSearchParams();
    if (specialty.trim()) params.set("department", specialty.trim());
    if (city.trim()) params.set("location", city.trim());
    router.push(`/doctors${params.size ? `?${params.toString()}` : ""}`);
  }

  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduceMotion ? 0 : 0.45, ease: "easeOut" }}
    >
      <form
        onSubmit={searchSpecialists}
        className="mt-8 grid gap-3 rounded-2xl border border-teal-100 bg-white p-3 shadow-lg shadow-teal-900/5 sm:grid-cols-[1fr_1fr_auto]"
        aria-label="Quick specialist search"
      >
        <label className="sr-only" htmlFor="hero-specialty">Specialty</label>
        <input
          id="hero-specialty"
          value={specialty}
          onChange={(event) => setSpecialty(event.target.value)}
          placeholder="Specialty, e.g. Cardiology"
          className="min-w-0 rounded-xl px-4 py-3 text-sm text-slate-900 outline-none focus:ring-2 focus:ring-teal-100"
        />
        <label className="sr-only" htmlFor="hero-city">City</label>
        <input
          id="hero-city"
          value={city}
          onChange={(event) => setCity(event.target.value)}
          placeholder="City, e.g. Dhaka"
          className="min-w-0 rounded-xl border-t border-slate-100 px-4 py-3 text-sm text-slate-900 outline-none focus:ring-2 focus:ring-teal-100 sm:border-l sm:border-t-0"
        />
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 px-5 py-3 font-semibold text-white transition hover:bg-teal-800"
        >
          <Search aria-hidden="true" size={17} />
          Search
        </button>
      </form>
    </motion.div>
  );
}
