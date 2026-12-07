"use client";
import Link from "next/link";
import { useActionState } from "react";
import { signIn, type AuthState } from "@/app/(auth)/actions";
import { FormMessage, GoogleButton, SubmitButton, googleEnabled } from "./auth-shell";

export function LoginForm({ next, linkError }: { next?: string; linkError?: string }) {
  const [state, action, pending] = useActionState<AuthState, FormData>(signIn, { error: linkError });
  return (
    <div className="auth-form">
      <GoogleButton next={next} />
      {googleEnabled && <div className="divider"><span>or with email</span></div>}
      <form action={action} className="auth-fields" noValidate>
        <input type="hidden" name="next" value={next ?? "/dashboard"} />
        <div className="field">
          <label htmlFor="email">Email</label>
          <input id="email" name="email" type="email" autoComplete="email" required defaultValue={state.email} />
        </div>
        <div className="field">
          <div className="label-row"><label htmlFor="password">Password</label><Link href="/forgot-password" className="small-link">Forgot it?</Link></div>
          <input id="password" name="password" type="password" autoComplete="current-password" required />
        </div>
        <FormMessage error={state.error} ok={state.ok} />
        <SubmitButton pending={pending}>Log in</SubmitButton>
      </form>
      <p className="hint switch">New here? <Link href="/signup">Create an account</Link></p>
    </div>
  );
}
