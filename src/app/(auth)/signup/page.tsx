import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/auth-shell";
import { SignupForm } from "@/components/auth/signup-form";
import { SetupNotice } from "@/components/auth/setup-notice";

export const metadata: Metadata = { title: "Create your account" };

export default function SignupPage() {
  return (
    <AuthShell title="Create your free account" subtitle="Two minutes to set up. No card, no catch.">
      <SetupNotice />
      <SignupForm />
    </AuthShell>
  );
}
