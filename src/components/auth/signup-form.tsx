"use client";
import Link from "next/link";
import { useActionState, useState } from "react";
import { motion } from "motion/react";
import { signUp, type AuthState } from "@/app/(auth)/actions";
import { FormMessage, GoogleButton, SubmitButton, googleEnabled } from "./auth-shell";

function strength(pw: string) {
  let s = 0;
  if (pw.length >= 8) s++;
  if (pw.length >= 12) s++;
  if (/[0-9]/.test(pw) && /[A-Za-z]/.test(pw)) s++;
  if (/[^A-Za-z0-9]/.test(pw)) s++;
  return s;
}
const LABELS = ["Too short", "Weak", "Okay", "Strong", "Very strong"];
const COLORS = ["var(--danger)", "var(--coral)", "var(--citrus)", "var(--mint)", "var(--mint)"];

export function SignupForm() {
  const [state, action, pending] = useActionState<AuthState, FormData>(signUp, {});
  const [pw, setPw] = useState("");
  const s = strength(pw);
  if (state.ok) {
    return (
      <motion.div className="auth-form sent" initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
        <svg width="64" height="64" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="28" fill="none" stroke="var(--mint)" strokeWidth="4" /><motion.path d="M20 33l8 8 16-17" fill="none" stroke="var(--mint)" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.2, duration: 0.5 }} /></svg>
        <FormMessage ok={state.ok} />
        <Link href="/login" className="btn">Back to log in</Link>
      </motion.div>
    );
  }
  return (
    <div className="auth-form">
      <GoogleButton next="/onboarding" />
      {googleEnabled && <div className="divider"><span>or with email</span></div>}
      <form action={action} className="auth-fields" noValidate>
        <div className="field">
          <label htmlFor="name">First name</label>
          <input id="name" name="name" autoComplete="given-name" required maxLength={60} />
        </div>
        <div className="field">
          <label htmlFor="email">Email</label>
          <input id="email" name="email" type="email" autoComplete="email" required defaultValue={state.email} />
        </div>
        <div className="field">
          <label htmlFor="password">Password</label>
          <input id="password" name="password" type="password" autoComplete="new-password" required minLength={8} value={pw} onChange={(e) => setPw(e.target.value)} aria-describedby="pw-hint" />
          <div className="meter" aria-hidden="true">
            {[0, 1, 2, 3].map((i) => <motion.i key={i} animate={{ background: i < s ? COLORS[s] : "var(--line)" }} />)}
          </div>
          <span id="pw-hint" className="hint">{pw ? LABELS[s] : "At least 8 characters, with a letter and a number"}</span>
        </div>
        <label className="check">
          <input type="checkbox" name="terms" required />
          <span>I&apos;m 16 or older and agree to the <Link href="/terms">terms</Link> and <Link href="/privacy">privacy policy</Link></span>
        </label>
        <FormMessage error={state.error} />
        <SubmitButton pending={pending}>Create account</SubmitButton>
      </form>
      <p className="hint switch">Already have an account? <Link href="/login">Log in</Link></p>
    </div>
  );
}
