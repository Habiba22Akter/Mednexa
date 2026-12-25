"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { apiRequest } from "@/lib/api";
import GoogleAuthButton from "./GoogleAuthButton";

export default function LoginForm() {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);

  async function quickDemoLogin(role: "patient" | "operator" | "admin") {
    setSubmitting(true);
    try {
      await apiRequest("/v1/auth/demo-login", {
        method: "POST",
        credentials: "include",
        body: JSON.stringify({ role }),
      });
      window.dispatchEvent(new Event("mednexa:auth-updated"));
      const requestedPath = new URLSearchParams(window.location.search).get("redirect");
      router.push(requestedPath?.startsWith("/") && !requestedPath.startsWith("//") ? requestedPath : role === "admin" ? "/dashboard/admin" : role === "operator" ? "/dashboard/operator" : "/dashboard/patient");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not open this account.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setSubmitting(true);

    try {
      await apiRequest<{ success: boolean }>("/v1/auth/login", {
        method: "POST",
        credentials: "include",
        body: JSON.stringify({
          email: formData.get("email"),
          password: formData.get("password"),
        }),
      });
      window.dispatchEvent(new Event("mednexa:auth-updated"));
      toast.success("You are signed in.");
      const requestedPath = new URLSearchParams(window.location.search).get("redirect");
      const destination =
        requestedPath?.startsWith("/") && !requestedPath.startsWith("//")
          ? requestedPath
          : "/";
      router.push(destination);
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not sign in.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <section className="mb-6 rounded-2xl border border-teal-200 bg-teal-50 p-4" aria-label="Quick demo sign-in">
        <h2 className="text-sm font-bold text-teal-950">Quick demo sign-in</h2>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {([ ["patient", "Patient"], ["operator", "Operator"], ["admin", "Admin"] ] as const).map(([role, label]) => (
            <button key={role} type="button" disabled={submitting} onClick={() => void quickDemoLogin(role)} className="rounded-xl border border-teal-200 bg-white px-2 py-2.5 text-sm font-semibold text-teal-900 hover:bg-teal-100 disabled:opacity-50">{label}</button>
          ))}
        </div>
        <p className="mt-3 text-xs leading-5 text-teal-900">First use creates the account. Demo operator cannot create appointment slots. Demo admin is read-only and cannot link specialists or change user roles.</p>
        <p className="mt-1 text-xs text-teal-800">Email: demo.[patient/operator/admin]@mednexa.local · Password: MednexaDemo2026!</p>
      </section>
      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label htmlFor="login-email" className="mb-2 block text-sm font-semibold text-slate-800">
            Email address
          </label>
          <input
            id="login-email"
            name="email"
            type="email"
            autoComplete="email"
            required
            placeholder="you@example.com"
            className="w-full rounded-xl border border-slate-300 px-4 py-3 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-teal-600 focus:ring-4 focus:ring-teal-100"
          />
        </div>
        <div>
          <label htmlFor="login-password" className="mb-2 block text-sm font-semibold text-slate-800">
            Password
          </label>
          <input
            id="login-password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            minLength={6}
            placeholder="Enter your password"
            className="w-full rounded-xl border border-slate-300 px-4 py-3 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-teal-600 focus:ring-4 focus:ring-teal-100"
          />
        </div>
        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-xl bg-teal-700 px-5 py-3.5 font-semibold text-white transition hover:bg-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 disabled:cursor-wait disabled:opacity-70"
        >
          {submitting ? "Signing in…" : "Sign in"}
        </button>
      </form>
      <div className="my-6 flex items-center gap-3 text-xs font-medium uppercase tracking-wide text-slate-400">
        <span className="h-px flex-1 bg-slate-200" />
        or
        <span className="h-px flex-1 bg-slate-200" />
      </div>
      <GoogleAuthButton mode="login" />
    </>
  );
}
