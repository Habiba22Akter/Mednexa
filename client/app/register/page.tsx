import type { Metadata } from "next";
import AuthCard from "@/components/auth/AuthCard";
import RegisterForm from "@/components/auth/RegisterForm";
import SiteFooter from "@/components/layout/SiteFooter";
import SiteHeader from "@/components/layout/SiteHeader";

export const metadata: Metadata = {
  title: "Register",
  description: "Create a Mednexa account using your Google account.",
};

export default function RegisterPage() {
  return (
    <main className="min-h-screen bg-slate-50">
      <SiteHeader />
      <AuthCard
        title="Create your account"
        description="Join Mednexa to start organizing your healthcare journey."
        alternateText="Already have an account?"
        alternateLabel="Sign in"
        alternateHref="/login"
      >
        <RegisterForm />
      </AuthCard>
      <SiteFooter />
    </main>
  );
}
