import type { Metadata } from "next";
import ProfileForm from "@/components/profile/ProfileForm";

export const metadata: Metadata = {
  title: "My Profile",
  description: "Manage your Mednexa profile details and profile image.",
};

export default function ProfilePage() {
  return (
    <main className="bg-slate-50">
      <section className="mx-auto max-w-5xl px-5 py-12 sm:px-8 md:py-16">
        <p className="text-sm font-bold uppercase tracking-[0.16em] text-teal-700">Account</p>
        <h1 className="mt-3 text-4xl font-bold tracking-tight text-slate-950">My Profile</h1>
        <p className="mt-4 max-w-2xl leading-7 text-slate-600">
          Update your personal details and profile image.
        </p>
        <div className="mt-8">
          <ProfileForm />
        </div>
      </section>
    </main>
  );
}
