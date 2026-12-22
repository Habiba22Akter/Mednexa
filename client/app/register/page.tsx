import type { Metadata } from "next";
import AuthCard from "@/components/auth/AuthCard";
import RegisterForm from "@/components/auth/RegisterForm";

export const metadata: Metadata = {
  title: "Register",
  description: "Create a Mednexa account using your Google account.",
};

export default function RegisterPage() {
  return (
    <main className="bg-slate-50">
      <AuthCard
        title="Create your account"
        description="Join Mednexa to start organizing your healthcare journey."
        alternateText="Already have an account?"
        alternateLabel="Sign in"
        alternateHref="/login"
      >
        <RegisterForm />
      </AuthCard>
    </main>
  );
}
