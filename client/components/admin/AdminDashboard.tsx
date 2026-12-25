"use client";

import {
  BadgeCheck,
  BarChart3,
  Ban,
  ChevronLeft,
  ChevronRight,
  CircleDollarSign,
  ClipboardCheck,
  FileWarning,
  RefreshCw,
  Shield,
  ShieldCheck,
  Users,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { apiRequest } from "@/lib/api";

interface PageResult<T> {
  data: T[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
}

interface ApiData<T> {
  success: boolean;
  data: T;
}

interface AdminOverview {
  totalUsers: number;
  usersByRole: { admin: number; operator: number; patient: number };
  totalDoctorListings: number;
  verifiedDoctorListings: number;
  suspendedDoctorListings: number;
  totalAppointments: number;
  activeAppointments: number;
  appointmentStatuses: Record<string, number>;
  revenue: Array<{ currency: string; amount: number; count: number }>;
  topSpecialties: Array<{ specialty: string; appointments: number }>;
}

interface DoctorListing {
  id: string;
  name: string;
  department: string;
  location: string;
  clinicAffiliation: string | null;
  consultationFee: number;
  currency: string;
  isVerified: boolean;
  isSuspended: boolean;
  isDemo: boolean;
  operatorLinked: boolean;
  documentsSubmitted: false;
}

interface OperatorApplication {
  id: string;
  name: string;
  email: string;
  role: "operator";
  operatorStatus: "pending" | "verified" | "rejected" | null;
  createdAt: string;
  phoneNumber: string | null;
  bio: string | null;
  linkedDoctor: {
    id: string;
    name: string;
    department: string;
    isVerified: boolean;
    isSuspended: boolean;
  } | null;
  documentsSubmitted: false;
}

interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: "admin" | "operator" | "patient";
  operatorStatus: "pending" | "verified" | "rejected" | null;
  createdAt: string;
}

interface SessionResponse { authenticated: boolean; user: { isDemoAccount?: boolean } | null }

interface Transaction {
  id: string;
  patient: string;
  doctor: string;
  mode: "online" | "in_person";
  provider: string;
  status: string;
  amount: number;
  currency: string;
  paymentReference: string | null;
  createdAt: string;
  paidAt: string | null;
  paidBy: string | null;
}

interface AuditResult extends PageResult<Transaction> {
  note: string;
}

interface DashboardState {
  overview: AdminOverview;
  pendingDoctors: PageResult<DoctorListing>;
  allDoctors: PageResult<DoctorListing>;
  pendingOperators: PageResult<OperatorApplication>;
  verifiedOperators: PageResult<OperatorApplication>;
  users: PageResult<AdminUser>;
  audit: AuditResult;
}

function formatMoney(amount: number, currency: string) {
  return new Intl.NumberFormat("en", {
    style: "currency",
    currency: currency.toUpperCase(),
  }).format(amount / 100);
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-BD", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export default function AdminDashboard() {
  const router = useRouter();
  const [state, setState] = useState<DashboardState | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [busyAction, setBusyAction] = useState("");
  const [selectedDoctors, setSelectedDoctors] = useState<Record<string, string>>({});
  const [doctorSearch, setDoctorSearch] = useState("");
  const [doctorStatusFilter, setDoctorStatusFilter] = useState("pending");
  const [doctorDepartmentFilter, setDoctorDepartmentFilter] = useState("all");
  const [doctorLocationFilter, setDoctorLocationFilter] = useState("all");
  const [operatorSearch, setOperatorSearch] = useState("");
  const [userSearch, setUserSearch] = useState("");
  const [transactionSearch, setTransactionSearch] = useState("");
  const [transactionStatusFilter, setTransactionStatusFilter] = useState("all");
  const [readOnlyDemoAdmin, setReadOnlyDemoAdmin] = useState(false);

  const loadDashboard = useCallback(async (refresh = false) => {
    setError("");
    if (refresh) setRefreshing(true);
    else setLoading(true);
    try {
      const [overview, pendingDoctors, allDoctors, pendingOperators, verifiedOperators, users, audit] =
        await Promise.all([
          apiRequest<ApiData<AdminOverview>>("/v1/admin/overview", { credentials: "include" }),
          apiRequest<ApiData<PageResult<DoctorListing>>>(
            "/v1/admin/doctors?status=pending&limit=100",
            { credentials: "include" },
          ),
          apiRequest<ApiData<PageResult<DoctorListing>>>(
            "/v1/admin/doctors?status=all&limit=100",
            { credentials: "include" },
          ),
          apiRequest<ApiData<PageResult<OperatorApplication>>>(
            "/v1/admin/operators?status=pending&limit=100",
            { credentials: "include" },
          ),
          apiRequest<ApiData<PageResult<OperatorApplication>>>(
            "/v1/admin/operators?status=verified&limit=100",
            { credentials: "include" },
          ),
          apiRequest<ApiData<PageResult<AdminUser>>>("/v1/admin/users?role=all&limit=100", {
            credentials: "include",
          }),
          apiRequest<ApiData<AuditResult>>("/v1/admin/transactions?page=1&limit=20", {
            credentials: "include",
          }),
        ]);
      setState({
        overview: overview.data,
        pendingDoctors: pendingDoctors.data,
        allDoctors: allDoctors.data,
        pendingOperators: pendingOperators.data,
        verifiedOperators: verifiedOperators.data,
        users: users.data,
        audit: audit.data,
      });
    } catch (reason) {
      if (reason instanceof Error && reason.message.toLowerCase().includes("authentication")) {
        router.replace("/login?redirect=/dashboard/admin");
        return;
      }
      setError(reason instanceof Error ? reason.message : "Could not load the admin dashboard.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [router]);

  useEffect(() => {
    void apiRequest<SessionResponse>("/v1/auth/me", { credentials: "include" })
      .then((response) => setReadOnlyDemoAdmin(response.user?.isDemoAccount === true));
    const timer = window.setTimeout(() => void loadDashboard(), 0);
    return () => window.clearTimeout(timer);
  }, [loadDashboard]);

  async function runAction(actionId: string, request: () => Promise<unknown>) {
    setBusyAction(actionId);
    setError("");
    try {
      await request();
      await loadDashboard(true);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The admin action could not be completed.");
    } finally {
      setBusyAction("");
    }
  }

  async function setDoctorState(doctor: DoctorListing, update: { isVerified?: boolean; isSuspended?: boolean }) {
    const label = update.isSuspended === true
      ? "Suspend this doctor listing? New patient bookings will be blocked."
      : update.isSuspended === false
        ? "Reactivate this doctor listing?"
        : update.isVerified
          ? "Approve this doctor listing for the public directory? License documents are not collected here; only confirm after completing the required credential review through your approved process."
          : "Remove verification from this doctor listing?";
    if (!window.confirm(label)) return;
    await runAction(doctor.id, () =>
      apiRequest(`/v1/admin/doctors/${encodeURIComponent(doctor.id)}`, {
        method: "PATCH",
        credentials: "include",
        body: JSON.stringify(update),
      }),
    );
  }

  async function reviewOperator(application: OperatorApplication, operatorStatus: "verified" | "rejected") {
    if (operatorStatus === "rejected" && !window.confirm("Reject this operator application?")) return;
    const doctorId = selectedDoctors[application.id] || application.linkedDoctor?.id;
    if (operatorStatus === "verified" && !doctorId) {
      setError("Approve and verify a doctor listing first, then select it to link this operator.");
      return;
    }
    await runAction(application.id, () =>
      apiRequest(`/v1/admin/operators/${encodeURIComponent(application.id)}`, {
        method: "PATCH",
        credentials: "include",
        body: JSON.stringify({
          operatorStatus,
          ...(operatorStatus === "verified" && doctorId ? { doctorId } : {}),
        }),
      }),
    );
  }

  async function changeUserRole(user: AdminUser, role: "patient" | "operator") {
    if (!window.confirm(`Change ${user.name}'s role to ${role}?`)) return;
    await runAction(user.id, () =>
      apiRequest(`/v1/admin/users/${encodeURIComponent(user.id)}/role`, {
        method: "PATCH",
        credentials: "include",
        body: JSON.stringify({ role }),
      }),
    );
  }

  async function loadAuditPage(page: number) {
    if (!state) return;
    setBusyAction("transactions");
    setError("");
    try {
      const response = await apiRequest<ApiData<AuditResult>>(
        `/v1/admin/transactions?page=${page}&limit=${state.audit.pagination.limit}`,
        { credentials: "include" },
      );
      setState((current) => current ? { ...current, audit: response.data } : current);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not load payment records.");
    } finally {
      setBusyAction("");
    }
  }

  async function loadDoctorPage(status: "pending" | "all", page: number) {
    if (!state) return;
    const key = status === "pending" ? "pendingDoctors" : "allDoctors";
    setBusyAction(key);
    setError("");
    try {
      const response = await apiRequest<ApiData<PageResult<DoctorListing>>>(
        `/v1/admin/doctors?status=${status}&page=${page}&limit=100`,
        { credentials: "include" },
      );
      setState((current) => current ? { ...current, [key]: response.data } : current);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not load doctor listings.");
    } finally {
      setBusyAction("");
    }
  }

  async function loadOperatorPage(page: number) {
    if (!state) return;
    setBusyAction("operators");
    setError("");
    try {
      const response = await apiRequest<ApiData<PageResult<OperatorApplication>>>(
        `/v1/admin/operators?status=pending&page=${page}&limit=100`,
        { credentials: "include" },
      );
      setState((current) => current ? { ...current, pendingOperators: response.data } : current);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not load operator applications.");
    } finally {
      setBusyAction("");
    }
  }

  async function loadUserPage(page: number) {
    if (!state) return;
    setBusyAction("users");
    setError("");
    try {
      const response = await apiRequest<ApiData<PageResult<AdminUser>>>(
        `/v1/admin/users?role=all&page=${page}&limit=100`,
        { credentials: "include" },
      );
      setState((current) => current ? { ...current, users: response.data } : current);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not load user accounts.");
    } finally {
      setBusyAction("");
    }
  }

  if (loading) {
    return <p className="rounded-xl bg-white p-8 text-center text-slate-600">Loading admin dashboard…</p>;
  }
  if (!state) {
    return (
      <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-6 text-red-800">
        <p>{error || "Admin access is required to view this dashboard."}</p>
        <button
          type="button"
          onClick={() => void loadDashboard(true)}
          disabled={refreshing}
          className="mt-4 rounded-lg border border-red-300 px-4 py-2 text-sm font-semibold hover:bg-red-100 disabled:opacity-50"
        >
          Try again
        </button>
      </div>
    );
  }

  const linkableDoctors = state.allDoctors.data.filter(
    (doctor) => doctor.isVerified && !doctor.isSuspended,
  );
  const normalizedDoctorSearch = doctorSearch.trim().toLowerCase();
  const doctorDepartments = [...new Set(state.allDoctors.data.map((doctor) => doctor.department))].sort();
  const doctorLocations = [...new Set(state.allDoctors.data.map((doctor) => doctor.location))].sort();
  const visibleManagedDoctors = state.allDoctors.data.filter((doctor) => {
    const statusMatches = doctorStatusFilter === "all"
      || (doctorStatusFilter === "pending" && !doctor.isVerified && !doctor.isSuspended)
      || (doctorStatusFilter === "verified" && doctor.isVerified && !doctor.isSuspended)
      || (doctorStatusFilter === "suspended" && doctor.isSuspended);
    const searchMatches = `${doctor.name} ${doctor.department} ${doctor.location} ${doctor.clinicAffiliation ?? ""}`
      .toLowerCase().includes(normalizedDoctorSearch);
    const departmentMatches = doctorDepartmentFilter === "all" || doctor.department === doctorDepartmentFilter;
    const locationMatches = doctorLocationFilter === "all" || doctor.location === doctorLocationFilter;
    return statusMatches && departmentMatches && locationMatches && searchMatches;
  });
  const visibleOperators = state.pendingOperators.data.filter((operator) =>
    `${operator.name} ${operator.email} ${operator.phoneNumber ?? ""} ${operator.linkedDoctor?.name ?? ""}`
      .toLowerCase().includes(operatorSearch.trim().toLowerCase()),
  );
  const visibleVerifiedOperators = state.verifiedOperators.data.filter((operator) =>
    `${operator.name} ${operator.email} ${operator.phoneNumber ?? ""} ${operator.linkedDoctor?.name ?? ""}`
      .toLowerCase().includes(operatorSearch.trim().toLowerCase()),
  );
  const visibleUsers = state.users.data.filter((user) =>
    `${user.name} ${user.email} ${user.role} ${user.operatorStatus ?? ""}`
      .toLowerCase().includes(userSearch.trim().toLowerCase()),
  );
  const visibleTransactions = state.audit.data.filter((transaction) => {
    const statusMatches = transactionStatusFilter === "all" || transaction.status === transactionStatusFilter;
    const searchMatches = `${transaction.patient} ${transaction.doctor} ${transaction.provider} ${transaction.status} ${transaction.paymentReference ?? ""}`
      .toLowerCase().includes(transactionSearch.trim().toLowerCase());
    return statusMatches && searchMatches;
  });

  return (
    <div className="space-y-10">
      {error && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-red-800">
          <p>{error}</p>
          <button type="button" onClick={() => setError("")} className="font-semibold underline">
            Dismiss
          </button>
        </div>
      )}
      {readOnlyDemoAdmin && <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-950">You are signed in as Demo Admin. You can review dashboard information, but linking specialists, reviewing listings, and changing user roles are disabled. Main admin accounts can perform these actions.</p>}

      <section aria-labelledby="overview-heading">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="overview-heading" className="text-2xl font-bold text-slate-950">
              Global overview
            </h2>
            <p className="mt-1 text-sm text-slate-600">Live aggregates from platform account and appointment records.</p>
          </div>
          <button
            type="button"
            onClick={() => void loadDashboard(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw aria-hidden="true" size={15} className={refreshing ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Metric icon={<Users aria-hidden="true" />} label="Total users" value={state.overview.totalUsers.toLocaleString()} detail={`${state.overview.usersByRole.patient} patients · ${state.overview.usersByRole.operator} operators`} />
          <Metric icon={<BadgeCheck aria-hidden="true" />} label="Doctor listings" value={state.overview.totalDoctorListings.toLocaleString()} detail={`${state.overview.verifiedDoctorListings} verified · ${state.overview.suspendedDoctorListings} suspended`} />
          <Metric icon={<ClipboardCheck aria-hidden="true" />} label="Active appointments" value={state.overview.activeAppointments.toLocaleString()} detail={`${state.overview.totalAppointments} total appointments`} />
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-2 text-sm font-medium text-slate-600">
              <CircleDollarSign aria-hidden="true" size={18} />
              Total recorded revenue
            </div>
            {state.overview.revenue.length ? state.overview.revenue.map((item) => (
              <p key={item.currency} className="mt-2 text-xl font-bold text-slate-950">
                {formatMoney(item.amount, item.currency)}
                <span className="ml-2 text-xs font-medium text-slate-500">{item.count} payments</span>
              </p>
            )) : <p className="mt-2 text-xl font-bold text-slate-950">No paid appointments</p>}
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-2 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm" aria-label="Appointment and payment status counts">
          <span className="mr-1 self-center text-sm font-semibold text-slate-800">Appointment / payment status:</span>
          {Object.entries({
            "Pending payment": state.overview.appointmentStatuses.pending_payment ?? 0,
            "Paid / confirmed": state.overview.appointmentStatuses.confirmed ?? 0,
            "Payment failed": state.overview.appointmentStatuses.payment_failed ?? 0,
            "Cancelled": state.overview.appointmentStatuses.cancelled ?? 0,
            "In-person unpaid": state.overview.appointmentStatuses.in_person_unpaid ?? 0,
            "In-person paid": state.overview.appointmentStatuses.in_person_paid ?? 0,
          }).map(([label, count]) => (
            <span key={label} className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700">{label}: {count}</span>
          ))}
        </div>
        <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="flex items-center gap-2 font-bold text-slate-900">
            <BarChart3 aria-hidden="true" size={18} className="text-teal-700" />
            Top specialties by appointments
          </h3>
          {state.overview.topSpecialties.length ? (
            <div className="mt-4 flex flex-wrap gap-3">
              {state.overview.topSpecialties.map((item) => (
                <span key={item.specialty} className="rounded-full bg-teal-50 px-3 py-1.5 text-sm font-medium text-teal-900">
                  {item.specialty} · {item.appointments}
                </span>
              ))}
            </div>
          ) : <p className="mt-3 text-sm text-slate-600">No appointment activity yet.</p>}
        </div>
      </section>

      <section aria-labelledby="doctor-management-heading">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="doctor-management-heading" className="text-2xl font-bold text-slate-950">Doctor verification &amp; management</h2>
            <p className="mt-1 text-sm text-slate-600">{state.pendingDoctors.pagination.total} pending · {state.overview.verifiedDoctorListings} verified · {state.overview.suspendedDoctorListings} suspended</p>
          </div>
        </div>
        <div className="mb-4 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-950">
          <FileWarning aria-hidden="true" className="mt-0.5 shrink-0" size={18} />
          <p>License documents and certificates are not collected or stored in this version. Review credentials independently before enabling a listing.</p>
        </div>
        <div className="mb-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <SearchInput label="Search name, clinic, department, or area" value={doctorSearch} onChange={setDoctorSearch} />
          <label className="text-sm font-medium text-slate-700">Department
            <select value={doctorDepartmentFilter} onChange={(event) => setDoctorDepartmentFilter(event.target.value)} className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5">
              <option value="all">All departments</option>{doctorDepartments.map((department) => <option key={department} value={department}>{department}</option>)}
            </select>
          </label>
          <label className="text-sm font-medium text-slate-700">Area
            <select value={doctorLocationFilter} onChange={(event) => setDoctorLocationFilter(event.target.value)} className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5">
              <option value="all">All areas</option>{doctorLocations.map((location) => <option key={location} value={location}>{location}</option>)}
            </select>
          </label>
          <label className="text-sm font-medium text-slate-700">Status
            <select value={doctorStatusFilter} onChange={(event) => setDoctorStatusFilter(event.target.value)} className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5">
              <option value="all">All statuses</option><option value="pending">Pending</option><option value="verified">Verified and active</option><option value="suspended">Suspended</option>
            </select>
          </label>
        </div>
        {visibleManagedDoctors.length ? (
          <div className="grid gap-4 lg:grid-cols-2">
            {visibleManagedDoctors.map((doctor) => (
                <DoctorReviewCard
                  key={doctor.id}
                  doctor={doctor}
                  busy={busyAction === doctor.id}
                  onAction={setDoctorState}
                />
              ))}
          </div>
        ) : <EmptyState>No doctor listings match these filters.</EmptyState>}
        <Pagination
          page={state.allDoctors.pagination.page}
          totalPages={state.allDoctors.pagination.totalPages}
          busy={busyAction === "allDoctors"}
          onPage={(page) => void loadDoctorPage("all", page)}
        />
      </section>

      <section aria-labelledby="operator-review-heading">
        <h2 id="operator-review-heading" className="mb-4 text-2xl font-bold text-slate-950">Pending specialist applications</h2>
        <div className="mb-4"><SearchInput label="Search pending operators" value={operatorSearch} onChange={setOperatorSearch} /></div>
        <div className="mb-4 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-950">
          <FileWarning aria-hidden="true" className="mt-0.5 shrink-0" size={18} />
          <p>Operator applications currently include account/profile details only. No license uploads are present. Verify credentials independently, approve the doctor listing, then link it here to enable the operator dashboard.</p>
        </div>
        {visibleOperators.length ? (
          <div className="grid gap-4 lg:grid-cols-2">
            {visibleOperators.map((application) => (
              <article key={application.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="font-bold text-slate-950">{application.name}</h3>
                    <p className="mt-1 text-sm text-slate-600">{application.email}</p>
                    {application.phoneNumber && <p className="mt-1 text-sm text-slate-600">{application.phoneNumber}</p>}
                    <p className="mt-2 text-xs text-slate-500">Applied {formatDate(application.createdAt)}</p>
                  </div>
                  <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-900">Pending</span>
                </div>
                {application.bio && <p className="mt-3 rounded-lg bg-slate-50 p-3 text-sm leading-6 text-slate-700">{application.bio}</p>}
                <label className="mt-4 block text-sm font-medium text-slate-700" htmlFor={`link-doctor-${application.id}`}>
                  Link an approved doctor listing
                </label>
                <select
                  id={`link-doctor-${application.id}`}
                  value={selectedDoctors[application.id] ?? application.linkedDoctor?.id ?? ""}
                  onChange={(event) => setSelectedDoctors((current) => ({ ...current, [application.id]: event.target.value }))}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-slate-900"
                >
                  <option value="">Select a verified listing</option>
                  {application.linkedDoctor &&
                    !linkableDoctors.some((doctor) => doctor.id === application.linkedDoctor?.id) && (
                      <option value={application.linkedDoctor.id} disabled>
                        {application.linkedDoctor.name} · unavailable for operator access
                      </option>
                    )}
                  {linkableDoctors.map((doctor) => (
                    <option
                      key={doctor.id}
                      value={doctor.id}
                      disabled={doctor.operatorLinked && doctor.id !== application.linkedDoctor?.id}
                    >
                      {doctor.name} · {doctor.department}{doctor.operatorLinked && doctor.id !== application.linkedDoctor?.id ? " · already linked" : ""}
                    </option>
                  ))}
                </select>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                  disabled={readOnlyDemoAdmin || busyAction === application.id || !((selectedDoctors[application.id] ?? application.linkedDoctor?.id))}
                    onClick={() => void reviewOperator(application, "verified")}
                    className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Verify &amp; link
                  </button>
                  <button
                    type="button"
                    disabled={readOnlyDemoAdmin || busyAction === application.id}
                    onClick={() => void reviewOperator(application, "rejected")}
                    className="rounded-lg border border-red-200 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
                  >
                    Reject
                  </button>
                </div>
              </article>
            ))}
          </div>
        ) : <EmptyState>{operatorSearch ? "No pending operator applications match your search." : "No pending operator applications."}</EmptyState>}
        <Pagination
          page={state.pendingOperators.pagination.page}
          totalPages={state.pendingOperators.pagination.totalPages}
          busy={busyAction === "operators"}
          onPage={(page) => void loadOperatorPage(page)}
        />
      </section>

      <section aria-labelledby="operator-link-heading">
        <h2 id="operator-link-heading" className="mb-2 text-2xl font-bold text-slate-950">Verified operator links</h2>
        <p className="mb-4 text-sm text-slate-600">Each operator account can manage one doctor listing, and each listing can have one operator. Reassigning an operator unlinks and un-verifies their previous listing.</p>
        {visibleVerifiedOperators.length > 0 ? (
          <div className="grid gap-4 lg:grid-cols-2">
            {visibleVerifiedOperators.map((operator) => (
              <article key={operator.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="font-bold text-slate-950">{operator.name}</h3>
                    <p className="mt-1 text-sm text-slate-600">{operator.email}</p>
                    <p className="mt-2 text-sm text-slate-700">Currently linked: {operator.linkedDoctor ? `${operator.linkedDoctor.name} · ${operator.linkedDoctor.department}` : "No doctor listing"}</p>
                  </div>
                  <StatusBadge value="verified operator" />
                </div>
                <label className="mt-4 block text-sm font-medium text-slate-700" htmlFor={`manage-link-${operator.id}`}>Verified doctor listing</label>
                <select
                  id={`manage-link-${operator.id}`}
                  value={selectedDoctors[operator.id] ?? operator.linkedDoctor?.id ?? ""}
                  onChange={(event) => setSelectedDoctors((current) => ({ ...current, [operator.id]: event.target.value }))}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-slate-900"
                >
                  <option value="">Select a verified listing</option>
                  {operator.linkedDoctor && !linkableDoctors.some((doctor) => doctor.id === operator.linkedDoctor?.id) && (
                    <option value={operator.linkedDoctor.id} disabled>{operator.linkedDoctor.name} · currently unavailable</option>
                  )}
                  {linkableDoctors.map((doctor) => (
                    <option key={doctor.id} value={doctor.id} disabled={doctor.operatorLinked && doctor.id !== operator.linkedDoctor?.id}>
                      {doctor.name} · {doctor.department}{doctor.operatorLinked && doctor.id !== operator.linkedDoctor?.id ? " · linked to another operator" : ""}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={readOnlyDemoAdmin || busyAction === operator.id || !(selectedDoctors[operator.id] ?? operator.linkedDoctor?.id) || (selectedDoctors[operator.id] ?? operator.linkedDoctor?.id) === operator.linkedDoctor?.id}
                  onClick={() => void reviewOperator(operator, "verified")}
                  className="mt-3 rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Save doctor link
                </button>
              </article>
            ))}
          </div>
        ) : <EmptyState>{operatorSearch ? "No verified operator links match your search." : "No verified operators to manage."}</EmptyState>}
      </section>

      <section aria-labelledby="users-heading">
        <h2 id="users-heading" className="mb-4 text-2xl font-bold text-slate-950">User roles</h2>
        <div className="mb-4"><SearchInput label="Search users by name, email, role, or operator status" value={userSearch} onChange={setUserSearch} /></div>
        <p className="mb-4 rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm leading-6 text-blue-950">
          Admin accounts are intentionally read-only here. Provision or change admin access through trusted database administration. Changing a verified operator to patient removes their doctor link and un-verifies that listing.
        </p>
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-600">
              <tr><th className="px-4 py-3">User</th><th className="px-4 py-3">Current role</th><th className="px-4 py-3">Operator status</th><th className="px-4 py-3">Joined</th><th className="px-4 py-3">Change role</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visibleUsers.map((user) => (
                <UserRow key={user.id} user={user} busy={busyAction === user.id || readOnlyDemoAdmin} onRoleChange={changeUserRole} />
              ))}
              {visibleUsers.length === 0 && <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-600">No users match your search.</td></tr>}
            </tbody>
          </table>
        </div>
        <Pagination
          page={state.users.pagination.page}
          totalPages={state.users.pagination.totalPages}
          busy={busyAction === "users"}
          onPage={(page) => void loadUserPage(page)}
        />
      </section>

      <section aria-labelledby="transactions-heading">
        <h2 id="transactions-heading" className="mb-2 text-2xl font-bold text-slate-950">Transaction audit</h2>
        <p className="mb-4 text-sm text-slate-600">Audit view of persisted appointment payment records. No SSLCommerz provider is configured; online records are Mednexa Stripe sessions and in-person records are operator-entered clinic payments.</p>
        <div className="mb-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_220px]">
          <SearchInput label="Search appointments and payments" value={transactionSearch} onChange={setTransactionSearch} />
          <label className="text-sm font-medium text-slate-700">Payment / appointment status
            <select value={transactionStatusFilter} onChange={(event) => setTransactionStatusFilter(event.target.value)} className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2">
              <option value="all">All statuses</option><option value="pending_payment">Pending payment</option><option value="confirmed">Paid / confirmed</option><option value="payment_failed">Payment failed</option><option value="cancelled">Cancelled</option><option value="in_person_unpaid">Unpaid in person</option><option value="in_person_paid">Paid in person</option>
            </select>
          </label>
        </div>
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-600">
              <tr><th className="px-4 py-3">Date</th><th className="px-4 py-3">Patient</th><th className="px-4 py-3">Specialist</th><th className="px-4 py-3">Provider</th><th className="px-4 py-3">Amount</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Reference</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visibleTransactions.map((transaction) => (
                <tr key={transaction.id}>
                  <td className="whitespace-nowrap px-4 py-3 text-slate-700">{formatDate(transaction.createdAt)}</td>
                  <td className="px-4 py-3 font-medium text-slate-900">{transaction.patient}</td>
                  <td className="px-4 py-3 text-slate-700">{transaction.doctor}</td>
                  <td className="px-4 py-3 text-slate-700">{transaction.provider}</td>
                  <td className="whitespace-nowrap px-4 py-3 font-semibold text-slate-900">{formatMoney(transaction.amount, transaction.currency)}</td>
                  <td className="px-4 py-3"><StatusBadge value={transaction.status.replace(/_/g, " ")} /></td>
                  <td className="max-w-40 truncate px-4 py-3 text-xs text-slate-600" title={transaction.paymentReference ?? "No provider reference"}>{transaction.paymentReference ?? (transaction.paidBy ? `Clinic operator ${transaction.paidBy}` : "—")}</td>
                </tr>
              ))}
              {visibleTransactions.length === 0 && (
                <tr><td colSpan={7} className="px-4 py-8 text-center text-slate-600">No appointment or payment records match this search and status.</td></tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="mt-3 flex items-center justify-between gap-3">
          <p className="text-sm text-slate-600">Page {state.audit.pagination.page} of {Math.max(1, state.audit.pagination.totalPages)} · {state.audit.pagination.total} records</p>
          <div className="flex gap-2">
            <button type="button" onClick={() => void loadAuditPage(state.audit.pagination.page - 1)} disabled={state.audit.pagination.page <= 1 || busyAction === "transactions"} className="rounded-lg border border-slate-300 p-2 text-slate-700 hover:bg-slate-50 disabled:opacity-40" aria-label="Previous transaction page"><ChevronLeft aria-hidden="true" size={18} /></button>
            <button type="button" onClick={() => void loadAuditPage(state.audit.pagination.page + 1)} disabled={state.audit.pagination.page >= state.audit.pagination.totalPages || busyAction === "transactions"} className="rounded-lg border border-slate-300 p-2 text-slate-700 hover:bg-slate-50 disabled:opacity-40" aria-label="Next transaction page"><ChevronRight aria-hidden="true" size={18} /></button>
          </div>
        </div>
      </section>
    </div>
  );
}

function Metric({ icon, label, value, detail }: { icon: React.ReactNode; label: string; value: string; detail: string }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center gap-2 text-sm font-medium text-slate-600">{icon}{label}</div>
      <p className="mt-3 text-3xl font-bold text-slate-950">{value}</p>
      <p className="mt-1 text-xs text-slate-500">{detail}</p>
    </div>
  );
}

function SearchInput({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="block text-sm font-medium text-slate-700">
      {label}
      <input
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Type to filter results"
        className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-slate-900 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
      />
    </label>
  );
}

function DoctorReviewCard({
  doctor,
  busy,
  onAction,
}: {
  doctor: DoctorListing;
  busy: boolean;
  onAction: (doctor: DoctorListing, update: { isVerified?: boolean; isSuspended?: boolean }) => void;
}) {
  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-bold text-slate-950">{doctor.name}</h3>
          <p className="mt-1 text-sm text-teal-800">{doctor.department}</p>
          <p className="mt-1 text-sm text-slate-600">{doctor.clinicAffiliation ?? doctor.location} · {doctor.location}</p>
          <p className="mt-1 text-sm font-medium text-slate-800">{formatMoney(Math.round(doctor.consultationFee * 100), doctor.currency)} per consultation</p>
        </div>
        <StatusBadge value={doctor.isSuspended ? "suspended" : doctor.isVerified ? "verified" : "pending review"} />
      </div>
      <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
        {!doctor.isVerified && (
          <button type="button" disabled={busy} onClick={() => onAction(doctor, { isVerified: true })} className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-3 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50">
            <ShieldCheck aria-hidden="true" size={16} /> Approve listing
          </button>
        )}
        {doctor.isVerified && (
          <button type="button" disabled={busy} onClick={() => onAction(doctor, { isVerified: false })} className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">
            <Shield aria-hidden="true" size={16} /> Remove verification
          </button>
        )}
        <button type="button" disabled={busy} onClick={() => onAction(doctor, { isSuspended: !doctor.isSuspended })} className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-semibold disabled:opacity-50 ${doctor.isSuspended ? "border-teal-200 text-teal-800 hover:bg-teal-50" : "border-red-200 text-red-700 hover:bg-red-50"}`}>
          <Ban aria-hidden="true" size={16} /> {doctor.isSuspended ? "Reactivate listing" : "Suspend listing"}
        </button>
      </div>
    </article>
  );
}

function UserRow({
  user,
  busy,
  onRoleChange,
}: {
  user: AdminUser;
  busy: boolean;
  onRoleChange: (user: AdminUser, role: "patient" | "operator") => void;
}) {
  const [selectedRole, setSelectedRole] = useState<"patient" | "operator">(
    user.role === "operator" ? "operator" : "patient",
  );
  return (
    <tr>
      <td className="px-4 py-3"><p className="font-semibold text-slate-900">{user.name}</p><p className="text-xs text-slate-500">{user.email}</p></td>
      <td className="px-4 py-3 capitalize text-slate-700">{user.role}</td>
      <td className="px-4 py-3 text-slate-700">{user.role === "operator" ? user.operatorStatus ?? "Not reviewed" : "—"}</td>
      <td className="whitespace-nowrap px-4 py-3 text-slate-600">{formatDate(user.createdAt)}</td>
      <td className="px-4 py-3">
        {user.role === "admin" ? <span className="text-xs text-slate-500">Trusted DB only</span> : (
          <div className="flex gap-2">
            <select aria-label={`New role for ${user.name}`} value={selectedRole} onChange={(event) => setSelectedRole(event.target.value as "patient" | "operator")} className="rounded-lg border border-slate-300 px-2 py-1.5 text-sm">
              <option value="patient">Patient</option><option value="operator">Operator</option>
            </select>
            <button type="button" disabled={busy || selectedRole === user.role} onClick={() => onRoleChange(user, selectedRole)} className="rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-40">Save</button>
          </div>
        )}
      </td>
    </tr>
  );
}

function StatusBadge({ value }: { value: string }) {
  const tone = value === "verified" || value === "confirmed" || value === "in person paid"
    ? "bg-green-50 text-green-800"
    : value === "suspended" || value === "cancelled" || value === "payment failed" || value === "rejected"
      ? "bg-red-50 text-red-800"
      : "bg-amber-50 text-amber-900";
  return <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold capitalize ${tone}`}>{value}</span>;
}

function EmptyState({ children }: { children: React.ReactNode }) {
  return <p className="rounded-xl border border-slate-200 bg-white p-6 text-center text-slate-600">{children}</p>;
}

function Pagination({
  page,
  totalPages,
  busy,
  onPage,
}: {
  page: number;
  totalPages: number;
  busy: boolean;
  onPage: (page: number) => void;
}) {
  if (totalPages <= 1) return null;
  return (
    <div className="mt-3 flex items-center justify-between gap-3">
      <p className="text-sm text-slate-600">Page {page} of {totalPages}</p>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => onPage(page - 1)}
          disabled={page <= 1 || busy}
          aria-label="Previous page"
          className="rounded-lg border border-slate-300 p-2 text-slate-700 hover:bg-slate-50 disabled:opacity-40"
        >
          <ChevronLeft aria-hidden="true" size={18} />
        </button>
        <button
          type="button"
          onClick={() => onPage(page + 1)}
          disabled={page >= totalPages || busy}
          aria-label="Next page"
          className="rounded-lg border border-slate-300 p-2 text-slate-700 hover:bg-slate-50 disabled:opacity-40"
        >
          <ChevronRight aria-hidden="true" size={18} />
        </button>
      </div>
    </div>
  );
}
