"use client";

import { useEffect, useState } from "react";
import { apiRequest } from "@/lib/api";
import { toast } from "sonner";

type GoogleAuthButtonProps = {
  mode: "login" | "register";
  role?: "patient" | "operator";
};

const authErrorMessages: Record<string, string> = {
  google_not_configured: "Google sign-in is not configured on this server yet.",
  auth_not_configured: "Google sign-in or the session secret is not configured correctly.",
  google_sign_in_cancelled: "Google sign-in was cancelled.",
  invalid_oauth_state: "The sign-in session expired. Please try again.",
  google_sign_in_failed: "Google sign-in could not be completed. Please try again.",
};

export default function GoogleAuthButton({ mode, role = "patient" }: GoogleAuthButtonProps) {
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    const url = new URL(window.location.href);
    const error = url.searchParams.get("authError");
    if (!error) return;

    toast.error(authErrorMessages[error] ?? "Sign-in could not be completed.");
    url.searchParams.delete("authError");
    window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
  }, []);

  async function startGoogleSignIn() {
    setStarting(true);
    try {
      const response = await apiRequest<{ authorizationUrl: string }>("/v1/auth/google", {
        method: "POST",
        credentials: "include",
        body: JSON.stringify({ mode, role }),
      });
      window.location.assign(response.authorizationUrl);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not start Google sign-in.");
      setStarting(false);
    }
  }

  return (
    <button
      type="button"
      onClick={startGoogleSignIn}
      disabled={starting}
      className="flex w-full items-center justify-center gap-3 rounded-xl border border-slate-300 bg-white px-5 py-3.5 font-semibold text-slate-700 transition hover:border-slate-400 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 disabled:cursor-wait disabled:opacity-70"
    >
      <span
        aria-hidden="true"
        className="flex h-6 w-6 items-center justify-center rounded-full border border-slate-200 font-bold text-blue-600"
      >
        G
      </span>
      {starting ? "Connecting to Google…" : "Continue with Google"}
    </button>
  );
}
