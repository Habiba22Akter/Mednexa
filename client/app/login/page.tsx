import type { Metadata } from "next";
import AuthCard from "@/components/auth/AuthCard";
import LoginForm from "@/components/auth/LoginForm";
import SiteFooter from "@/components/layout/SiteFooter";
import SiteHeader from "@/components/layout/SiteHeader";

export const metadata: Metadata = {
  title: "Login",
  description: "Sign in to Mednexa with your Google account.",
};

export default function LoginPage() {
  return (
    <main className="min-h-screen bg-slate-50">
      <SiteHeader />
      <AuthCard
        title="Welcome back"
        description="Sign in to continue to your Mednexa account."
        alternateText="New to Mednexa?"
        alternateLabel="Create an account"
        alternateHref="/register"
      >
        <LoginForm />
      </AuthCard>
      <SiteFooter />
    </main>
  );
}
