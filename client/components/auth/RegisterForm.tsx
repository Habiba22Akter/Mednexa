"use client";

import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import GoogleAuthButton from "./GoogleAuthButton";

export default function RegisterForm() {
  const [role, setRole] = useState<"patient" | "operator">("patient");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    toast.info("Email and password registration is not connected yet. Continue with Google instead.");
  }

  return (
    <>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="register-name" className="mb-2 block text-sm font-semibold text-slate-800">
            Full name
          </label>
          <input
            id="register-name"
            name="name"
            type="text"
            autoComplete="name"
            required
            placeholder="Your full name"
            className="w-full rounded-xl border border-slate-300 px-4 py-3 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-teal-600 focus:ring-4 focus:ring-teal-100"
          />
        </div>
        <div>
          <label htmlFor="register-email" className="mb-2 block text-sm font-semibold text-slate-800">
            Email address
          </label>
          <input
            id="register-email"
            name="email"
            type="email"
            autoComplete="email"
            required
            placeholder="you@example.com"
            className="w-full rounded-xl border border-slate-300 px-4 py-3 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-teal-600 focus:ring-4 focus:ring-teal-100"
          />
        </div>
        <div>
          <label htmlFor="register-role" className="mb-2 block text-sm font-semibold text-slate-800">
            I am registering as
          </label>
          <select
            id="register-role"
            name="role"
            required
            value={role}
            onChange={(event) => {
              setRole(event.target.value === "operator" ? "operator" : "patient");
            }}
            className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-900 outline-none transition focus:border-teal-600 focus:ring-4 focus:ring-teal-100"
          >
            <option value="patient">Patient</option>
            <option value="operator">Doctor / Operator</option>
          </select>
        </div>
        <div>
          <label htmlFor="register-image" className="mb-2 block text-sm font-semibold text-slate-800">
            Profile image URL <span className="font-normal text-slate-500">(optional)</span>
          </label>
          <input
            id="register-image"
            name="profileImageUrl"
            type="url"
            autoComplete="url"
            placeholder="https://example.com/photo.jpg"
            className="w-full rounded-xl border border-slate-300 px-4 py-3 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-teal-600 focus:ring-4 focus:ring-teal-100"
          />
        </div>
        <div>
          <label htmlFor="register-password" className="mb-2 block text-sm font-semibold text-slate-800">
            Password
          </label>
          <input
            id="register-password"
            name="password"
            type="password"
            autoComplete="new-password"
            required
            minLength={6}
            pattern="(?=.*[a-z])(?=.*[A-Z]).{6,}"
            title="Use at least 6 characters, including one uppercase and one lowercase letter."
            placeholder="Create a password"
            className="w-full rounded-xl border border-slate-300 px-4 py-3 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-teal-600 focus:ring-4 focus:ring-teal-100"
          />
          <p className="mt-2 text-xs leading-5 text-slate-500">
            At least 6 characters, with one uppercase and one lowercase letter.
          </p>
        </div>
        <button
          type="submit"
          className="w-full rounded-xl bg-teal-700 px-5 py-3.5 font-semibold text-white transition hover:bg-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
        >
          Create account
        </button>
      </form>
      <div className="my-6 flex items-center gap-3 text-xs font-medium uppercase tracking-wide text-slate-400">
        <span className="h-px flex-1 bg-slate-200" />
        or
        <span className="h-px flex-1 bg-slate-200" />
      </div>
      <GoogleAuthButton mode="register" role={role} />
    </>
  );
}
