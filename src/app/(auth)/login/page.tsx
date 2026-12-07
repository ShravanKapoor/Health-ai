import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/auth-shell";
import { LoginForm } from "@/components/auth/login-form";
import { SetupNotice } from "@/components/auth/setup-notice";
import { safeNext } from "@/lib/safe-next";

export const metadata: Metadata = { title: "Log in" };

const LINK_ERRORS: Record<string, string> = {
  link: "That link has expired or was already used. Try again.",
  oauth: "Google sign-in didn't finish. Please try again.",
  "not-configured": "Sign-in isn't connected yet.",
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  return (
    <AuthShell title="Welcome back" subtitle="Log in to see your day.">
      <SetupNotice />
      <LoginForm next={safeNext(sp.next)} linkError={sp.error ? LINK_ERRORS[sp.error] : undefined} />
    </AuthShell>
  );
}
