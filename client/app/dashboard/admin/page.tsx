import type { Metadata } from "next";
import AdminDashboard from "@/components/admin/AdminDashboard";

export const metadata: Metadata = {
  title: "Admin Dashboard",
  description: "Review provider listings, manage platform users, and audit appointment payments.",
};

export default function AdminDashboardPage() {
  return (
    <main className="bg-slate-50">
      <section className="mx-auto max-w-7xl px-5 py-12 sm:px-8 md:py-16">
        <p className="text-sm font-bold uppercase tracking-[0.16em] text-teal-700">
          Platform administration
        </p>
        <h1 className="mt-3 text-4xl font-bold tracking-tight text-slate-950">
          Admin Dashboard
        </h1>
        <p className="mt-3 text-slate-600">
          Review provider listings, monitor platform activity, and audit recorded payments.
        </p>
        <div className="mt-8">
          <AdminDashboard />
        </div>
      </section>
    </main>
  );
}
