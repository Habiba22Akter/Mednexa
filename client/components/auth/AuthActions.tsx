"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  CalendarClock,
  ChevronDown,
  Heart,
  LayoutDashboard,
  LogOut,
  MapPinned,
  Settings2,
  Stethoscope,
} from "lucide-react";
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
  return "User (Patient)";
}

function dashboardLabel(role: string) {
  if (role === "operator") return "Operator Dashboard";
  if (role === "admin") return "Admin Dashboard";
  return "Patient Dashboard";
}

function appointmentsLabel(role: string) {
  if (role === "operator") return "Schedule Queue";
  if (role === "admin") return "Appointments Overview";
  return "My Appointments";
}

export default function AuthActions() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    function loadSession() {
      apiRequest<SessionResponse>("/v1/auth/me", { credentials: "include" })
        .then((response) => {
          if (active) setUser(response.authenticated ? response.user : null);
        })
        .catch((error: unknown) => {
          console.error("Could not check the current session:", error);
        });
    }

    function handleProfileUpdated(event: Event) {
      const updatedUser = (event as CustomEvent<AuthUser>).detail;
      if (updatedUser && typeof updatedUser.id === "string") {
        setUser(updatedUser);
        return;
      }
      loadSession();
    }

    loadSession();
    window.addEventListener("mednexa:profile-updated", handleProfileUpdated);
    window.addEventListener("mednexa:auth-updated", loadSession);

    return () => {
      active = false;
      window.removeEventListener("mednexa:profile-updated", handleProfileUpdated);
      window.removeEventListener("mednexa:auth-updated", loadSession);
    };
  }, []);

  useEffect(() => {
    if (!menuOpen) return;

    function handlePointerDown(event: PointerEvent) {
      if (event.target instanceof Node && !menuRef.current?.contains(event.target)) {
        setMenuOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setMenuOpen(false);
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen]);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await apiRequest<{ success: boolean }>("/v1/auth/logout", {
        method: "POST",
        credentials: "include",
      });
      setUser(null);
      setMenuOpen(false);
      toast.success("You have been signed out.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not sign out.");
    } finally {
      setLoggingOut(false);
    }
  }

  function showFeatureComingSoon(feature: string) {
    setMenuOpen(false);
    toast.info(`${feature} is coming in a future phase.`);
  }

  if (user) {
    const pendingOperator = user.role === "operator" && user.operatorStatus === "pending";

    return (
      <div className="relative" ref={menuRef}>
        <button
          type="button"
          aria-haspopup="menu"
          aria-expanded={menuOpen}
          aria-controls="account-menu"
          onClick={() => setMenuOpen((open) => !open)}
          className="flex max-w-[min(18rem,65vw)] items-center gap-2 rounded-full border border-slate-200 bg-white p-1.5 pr-2.5 text-left transition hover:border-teal-300 hover:bg-teal-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 sm:gap-3 sm:pr-3"
        >
          <span className="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-teal-100 text-sm font-bold text-teal-800">
            {user.profileImageUrl ? (
              <Image
                src={user.profileImageUrl}
                alt=""
                fill
                unoptimized
                sizes="40px"
                className="object-cover"
              />
            ) : (
              user.name.trim().charAt(0).toUpperCase() || "U"
            )}
          </span>
          <span className="min-w-0">
            <span className="block max-w-36 truncate text-sm font-semibold text-slate-800">
              {user.name}
            </span>
            <span className="mt-0.5 flex items-center gap-1.5">
              <span className="inline-flex max-w-32 items-center truncate rounded-full bg-teal-50 px-2 py-0.5 text-[11px] font-semibold text-teal-800">
                {roleLabel(user.role)}
              </span>
              {pendingOperator && (
                <span className="hidden text-[11px] font-medium text-amber-700 sm:inline">
                  Pending
                </span>
              )}
            </span>
          </span>
          <ChevronDown
            aria-hidden="true"
            size={16}
            className={`shrink-0 text-slate-500 transition-transform ${menuOpen ? "rotate-180" : ""}`}
          />
        </button>

        {menuOpen && (
          <div
            id="account-menu"
            role="menu"
            aria-label="Account options"
            className="absolute right-0 z-50 mt-2 w-72 max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-slate-200 bg-white py-2 shadow-xl shadow-slate-900/10"
          >
            <div className="border-b border-slate-100 px-4 py-3">
              <p className="truncate text-sm font-semibold text-slate-900">{user.name}</p>
              <p className="mt-0.5 truncate text-xs text-slate-500">{user.email}</p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-800">
                  {roleLabel(user.role)}
                </span>
                {user.role === "operator" && user.operatorStatus && (
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                      user.operatorStatus === "verified"
                        ? "bg-green-50 text-green-700"
                        : user.operatorStatus === "rejected"
                          ? "bg-red-50 text-red-700"
                          : "bg-amber-50 text-amber-800"
                    }`}
                  >
                    {user.operatorStatus === "pending"
                      ? "Pending verification"
                      : user.operatorStatus === "verified"
                        ? "Verified"
                        : "Verification rejected"}
                  </span>
                )}
              </div>
            </div>
            {user.role === "patient" || user.role === "operator" || user.role === "admin" ? (
              <Link
                href={
                  user.role === "admin"
                    ? "/dashboard/admin"
                    : user.role === "operator"
                      ? "/dashboard/operator"
                      : "/dashboard/patient"
                }
                role="menuitem"
                onClick={() => setMenuOpen(false)}
                className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm font-medium text-slate-700 transition hover:bg-slate-50 hover:text-teal-800 focus-visible:bg-slate-50 focus-visible:outline-none"
              >
                <LayoutDashboard aria-hidden="true" size={17} className="text-slate-500" />
                <span className="flex-1">{dashboardLabel(user.role)}</span>
              </Link>
            ) : (
              <button
                type="button"
                role="menuitem"
                onClick={() => showFeatureComingSoon(dashboardLabel(user.role))}
                className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm font-medium text-slate-700 transition hover:bg-slate-50 hover:text-teal-800 focus-visible:bg-slate-50 focus-visible:outline-none"
              >
                <LayoutDashboard aria-hidden="true" size={17} className="text-slate-500" />
                <span className="flex-1">{dashboardLabel(user.role)}</span>
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-500">
                  Soon
                </span>
              </button>
            )}
            {user.role !== "admin" && (user.role === "patient" ? (
              <Link
                href="/appointments"
                role="menuitem"
                onClick={() => setMenuOpen(false)}
                className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm font-medium text-slate-700 transition hover:bg-slate-50 hover:text-teal-800 focus-visible:bg-slate-50 focus-visible:outline-none"
              >
                <CalendarClock aria-hidden="true" size={17} className="text-slate-500" />
                <span className="flex-1">{appointmentsLabel(user.role)}</span>
              </Link>
            ) : user.role === "operator" ? (
              <Link
                href="/dashboard/operator/queue"
                role="menuitem"
                onClick={() => setMenuOpen(false)}
                className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm font-medium text-slate-700 transition hover:bg-slate-50 hover:text-teal-800 focus-visible:bg-slate-50 focus-visible:outline-none"
              >
                <CalendarClock aria-hidden="true" size={17} className="text-slate-500" />
                <span className="flex-1">{appointmentsLabel(user.role)}</span>
              </Link>
            ) : (
              <button
                type="button"
                role="menuitem"
                onClick={() => showFeatureComingSoon(appointmentsLabel(user.role))}
                className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm font-medium text-slate-700 transition hover:bg-slate-50 hover:text-teal-800 focus-visible:bg-slate-50 focus-visible:outline-none"
              >
                <CalendarClock aria-hidden="true" size={17} className="text-slate-500" />
                <span className="flex-1">{appointmentsLabel(user.role)}</span>
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-500">
                  Soon
                </span>
              </button>
            ))}
            {user.role === "patient" && (
              <Link
                href="/dashboard/patient/saved-specialists"
                role="menuitem"
                onClick={() => setMenuOpen(false)}
                className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm font-medium text-slate-700 transition hover:bg-slate-50 hover:text-teal-800 focus-visible:bg-slate-50 focus-visible:outline-none"
              >
                <Heart aria-hidden="true" size={17} className="text-slate-500" />
                <span className="flex-1">Saved specialists</span>
              </Link>
            )}
            <Link
              href="/profile"
              role="menuitem"
              onClick={() => setMenuOpen(false)}
              className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm font-medium text-slate-700 transition hover:bg-slate-50 hover:text-teal-800 focus-visible:bg-slate-50 focus-visible:outline-none"
            >
              <Settings2 aria-hidden="true" size={17} className="text-slate-500" />
              <span className="flex-1">Profile Settings</span>
            </Link>
            <div className="my-1 border-t border-slate-100" />
            <Link
              href="/doctors"
              role="menuitem"
              onClick={() => setMenuOpen(false)}
              className="flex items-center gap-3 px-4 py-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50 hover:text-teal-800 focus-visible:bg-slate-50 focus-visible:outline-none"
            >
              <Stethoscope aria-hidden="true" size={17} className="text-slate-500" />
              Find a specialist
            </Link>
            <Link
              href="/clinics-departments"
              role="menuitem"
              onClick={() => setMenuOpen(false)}
              className="flex items-center gap-3 px-4 py-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50 hover:text-teal-800 focus-visible:bg-slate-50 focus-visible:outline-none"
            >
              <MapPinned aria-hidden="true" size={17} className="text-slate-500" />
              Browse departments
            </Link>
            <div className="mt-1 border-t border-slate-100 px-2 pt-2">
              <button
                type="button"
                role="menuitem"
                onClick={handleLogout}
                disabled={loggingOut}
                className="flex w-full items-center gap-3 rounded-lg px-2 py-2.5 text-sm font-semibold text-red-700 transition hover:bg-red-50 focus-visible:bg-red-50 focus-visible:outline-none disabled:cursor-wait disabled:opacity-60"
              >
                <LogOut aria-hidden="true" size={17} />
                {loggingOut ? "Signing out…" : "Sign out"}
              </button>
            </div>
          </div>
        )}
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
