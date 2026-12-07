import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/auth-shell";
import { NewPasswordForm } from "@/components/auth/reset-forms";

export const metadata: Metadata = { title: "Choose a new password" };

export default function ResetPage() {
  return (
    <AuthShell title="Choose a new password" subtitle="At least 8 characters, with a letter and a number.">
      <NewPasswordForm />
    </AuthShell>
  );
}
