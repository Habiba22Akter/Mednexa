"use client";

import type { FormEvent } from "react";
import { useState } from "react";
import Link from "next/link";
import { apiRequest } from "@/lib/api";

interface Specialist { id: string; name: string; department: string; location: string }
interface ChatResponse { success: boolean; data: { answer: string; specialists: Specialist[] } }

export default function AiHealthAssistantPage() {
  const [message, setMessage] = useState("");
  const [answer, setAnswer] = useState("");
  const [specialists, setSpecialists] = useState<Specialist[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(""); setAnswer(""); setSpecialists([]);
    try {
      const result = await apiRequest<ChatResponse>("/v1/assistant/chat", { method: "POST", credentials: "include", body: JSON.stringify({ message }) });
      setAnswer(result.data.answer); setSpecialists(result.data.specialists);
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Assistant could not respond."); }
    finally { setBusy(false); }
  }
  return <main className="bg-slate-50"><section className="mx-auto max-w-3xl px-5 py-12 sm:px-8 md:py-16">
    <p className="text-sm font-bold uppercase tracking-wider text-teal-700">Mednexa AI</p><h1 className="mt-2 text-4xl font-bold text-slate-950">AI Health Assistant</h1>
    <div className="mt-5 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm leading-6 text-amber-950">For general information only. AI guidance cannot diagnose, prescribe, or replace a qualified clinician. For severe symptoms or immediate danger, contact local emergency services now.</div>
    <form onSubmit={submit} className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><label htmlFor="health-question" className="font-semibold text-slate-900">What health question or symptoms would you like to discuss?</label><textarea id="health-question" required maxLength={4000} rows={5} value={message} onChange={(event) => setMessage(event.target.value)} className="mt-3 block w-full rounded-lg border border-slate-300 p-3" placeholder="Describe symptoms, how long they have been present, and any relevant context."/><button disabled={busy} className="mt-4 rounded-lg bg-teal-700 px-5 py-3 font-semibold text-white disabled:opacity-50">{busy ? "Thinking…" : "Get general guidance"}</button><p className="mt-3 text-xs text-slate-500">Avoid sharing identifying or highly sensitive personal information.</p></form>
    {error && <p role="alert" className="mt-5 rounded-lg border border-red-200 bg-red-50 p-4 text-red-800">{error}{error.toLowerCase().includes("patient access") || error.toLowerCase().includes("authentication") ? <> If you are not signed in as a patient, <Link className="underline" href="/login?redirect=/ai-health-assistant">sign in</Link> first.</> : null}</p>}
    {answer && <section aria-live="polite" className="mt-6 rounded-2xl border border-slate-200 bg-white p-5"><h2 className="text-xl font-bold">General guidance</h2><p className="mt-3 whitespace-pre-wrap leading-7 text-slate-700">{answer}</p>{specialists.length > 0 && <div className="mt-5"><h3 className="font-bold">Available specialists to consider</h3><div className="mt-3 grid gap-3 sm:grid-cols-2">{specialists.map((doctor) => <Link key={doctor.id} href={`/doctors/${doctor.id}`} className="rounded-xl border border-slate-200 p-4 hover:border-teal-400"><strong>{doctor.name}</strong><span className="mt-1 block text-sm text-teal-700">{doctor.department} · {doctor.location}</span></Link>)}</div></div>}</section>}
  </section></main>;
}
