"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { apiRequest } from "@/lib/api";

interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: string;
  operatorStatus?: "pending" | "verified" | "rejected";
  profileImageUrl?: string;
}

interface SessionResponse {
  success: boolean;
  authenticated: boolean;
  user: AuthUser | null;
}

function roleLabel(role: string) {
  if (role === "operator") return "Doctor / Operator";
  if (role === "admin") return "Admin";
  return "Patient";
}

export default function AuthActions() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    let active = true;
    apiRequest<SessionResponse>("/v1/auth/me", { credentials: "include" })
      .then((response) => {
        if (active) setUser(response.authenticated ? response.user : null);
      })
      .catch((error: unknown) => {
        console.error("Could not check the current session:", error);
      });

    return () => {
      active = false;
    };
  }, []);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await apiRequest<{ success: boolean }>("/v1/auth/logout", {
        method: "POST",
        credentials: "include",
      });
      setUser(null);
      toast.success("You have been signed out.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not sign out.");
    } finally {
      setLoggingOut(false);
    }
  }

  if (user) {
    return (
      <div className="flex shrink-0 items-center gap-3">
        <div className="hidden text-right sm:block">
          <p className="max-w-36 truncate text-sm font-semibold text-slate-800">{user.name}</p>
          <p className="text-xs text-teal-700">
            {roleLabel(user.role)}
            {user.role === "operator" && user.operatorStatus === "pending"
              ? " · Pending verification"
              : ""}
          </p>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          disabled={loggingOut}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 transition hover:border-teal-700 hover:text-teal-700 disabled:opacity-60"
        >
          {loggingOut ? "Signing out…" : "Sign out"}
        </button>
      </div>
    );
  }

  return (
    <div className="flex shrink-0 items-center gap-2">
      <Link
        href="/login"
        className="rounded-lg border border-teal-700 px-3 py-2 text-sm font-semibold text-teal-800 transition hover:bg-teal-50 sm:px-4"
      >
        Login
      </Link>
      <Link
        href="/register"
        className="rounded-lg bg-teal-700 px-3 py-2 text-sm font-semibold text-white transition hover:bg-teal-800 sm:px-4"
      >
        Register
      </Link>
    </div>
  );
}
