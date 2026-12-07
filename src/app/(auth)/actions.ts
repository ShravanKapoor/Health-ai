"use server";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured, siteUrl } from "@/lib/supabase/env";
import { safeNext } from "@/lib/safe-next";
import { allow, clientIp, RULES } from "@/lib/rate-limit";

export type AuthState = { error?: string; ok?: string; email?: string };

const email = z.string().trim().toLowerCase().email("Enter a valid email address");
const password = z
  .string()
  .min(8, "Use at least 8 characters")
  .max(72, "Use 72 characters or fewer")
  .regex(/[A-Za-z]/, "Include at least one letter")
  .regex(/[0-9]/, "Include at least one number");

const SLOW_DOWN = "Too many attempts. Wait a few minutes and try again.";
const NOT_READY = "Sign-in isn't connected yet. Add the Supabase keys (see README) and try again.";

function friendly(message: string) {
  const m = message.toLowerCase();
  if (m.includes("invalid login")) return "That email and password don't match.";
  if (m.includes("email not confirmed")) return "Please confirm your email first. Check your inbox for the link.";
  if (m.includes("already registered")) return "An account with this email already exists. Try logging in.";
  if (m.includes("rate limit") || m.includes("too many")) return "Too many attempts. Wait a minute and try again.";
  if (m.includes("same as the old")) return "Choose a password you haven't used here before.";
  return "Something went wrong. Please try again.";
}

async function origin() {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? "https";
  return process.env.NEXT_PUBLIC_SITE_URL ? siteUrl() : host ? `${proto}://${host}` : siteUrl();
}

export async function signIn(_: AuthState, form: FormData): Promise<AuthState> {
  const parsed = z.object({ email, password: z.string().min(1, "Enter your password") }).safeParse(Object.fromEntries(form));
  const typed = String(form.get("email") ?? "");
  if (!parsed.success) return { error: parsed.error.issues[0].message, email: typed };
  if (!isSupabaseConfigured) return { error: NOT_READY, email: typed };
  const supabase = await createClient();
  const ip = await clientIp();
  if (!(await allow(supabase, RULES.signInIp, { anon: ip })) || !(await allow(supabase, RULES.signInEmail, { anon: parsed.data.email })))
    return { error: SLOW_DOWN, email: typed };
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) return { error: friendly(error.message), email: typed };
  redirect(safeNext(form.get("next")));
}

export async function signUp(_: AuthState, form: FormData): Promise<AuthState> {
  const parsed = z
    .object({ name: z.string().trim().min(1, "Tell us your name").max(60), email, password, terms: z.literal("on", { message: "Please accept the terms to continue" }) })
    .safeParse(Object.fromEntries(form));
  const typed = String(form.get("email") ?? "");
  if (!parsed.success) return { error: parsed.error.issues[0].message, email: typed };
  if (!isSupabaseConfigured) return { error: NOT_READY, email: typed };
  const supabase = await createClient();
  if (!(await allow(supabase, RULES.signUpIp, { anon: await clientIp() }))) return { error: SLOW_DOWN, email: typed };
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: { data: { full_name: parsed.data.name }, emailRedirectTo: `${await origin()}/auth/callback?next=/onboarding` },
  });
  if (error) return { error: friendly(error.message), email: typed };
  if (data.session) redirect("/onboarding"); // email confirmation turned off
  return { ok: `We sent a confirmation link to ${parsed.data.email}. Open it on this device to finish signing up.`, email: typed };
}

export async function signInWithGoogle(form: FormData) {
  if (!isSupabaseConfigured) redirect("/login?error=not-configured");
  const supabase = await createClient();
  const next = safeNext(form.get("next"));
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${await origin()}/auth/callback?next=${encodeURIComponent(next)}` },
  });
  if (error || !data.url) redirect("/login?error=oauth");
  redirect(data.url);
}

export async function requestReset(_: AuthState, form: FormData): Promise<AuthState> {
  const parsed = email.safeParse(form.get("email"));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  if (!isSupabaseConfigured) return { error: NOT_READY };
  const supabase = await createClient();
  if (!(await allow(supabase, RULES.resetIp, { anon: await clientIp() })) || !(await allow(supabase, RULES.resetEmail, { anon: parsed.data })))
    return { error: SLOW_DOWN };
  await supabase.auth.resetPasswordForEmail(parsed.data, { redirectTo: `${await origin()}/auth/callback?next=/reset-password` });
  // Same answer whether or not the account exists, so emails can't be probed.
  return { ok: "If that email has an account, a reset link is on its way. It works for one hour." };
}

export async function updatePassword(_: AuthState, form: FormData): Promise<AuthState> {
  const parsed = z
    .object({ password, confirm: z.string() })
    .refine((v) => v.password === v.confirm, { message: "The two passwords don't match" })
    .safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  if (!isSupabaseConfigured) return { error: NOT_READY };
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) return { error: error.message.toLowerCase().includes("session") ? "This reset link has expired. Request a new one." : friendly(error.message) };
  redirect("/dashboard");
}

export async function signOut() {
  if (isSupabaseConfigured) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  redirect("/");
}
