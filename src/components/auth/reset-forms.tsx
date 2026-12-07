"use client";
import Link from "next/link";
import { useActionState } from "react";
import { requestReset, updatePassword, type AuthState } from "@/app/(auth)/actions";
import { FormMessage, SubmitButton } from "./auth-shell";

export function ForgotForm() {
  const [state, action, pending] = useActionState<AuthState, FormData>(requestReset, {});
  return (
    <form action={action} className="auth-fields" noValidate>
      <div className="field">
        <label htmlFor="email">Email</label>
        <input id="email" name="email" type="email" autoComplete="email" required />
      </div>
      <FormMessage error={state.error} ok={state.ok} />
      <SubmitButton pending={pending}>Send reset link</SubmitButton>
      <p className="hint switch"><Link href="/login">Back to log in</Link></p>
    </form>
  );
}

export function NewPasswordForm() {
  const [state, action, pending] = useActionState<AuthState, FormData>(updatePassword, {});
  return (
    <form action={action} className="auth-fields" noValidate>
      <div className="field">
        <label htmlFor="password">New password</label>
        <input id="password" name="password" type="password" autoComplete="new-password" required minLength={8} />
      </div>
      <div className="field">
        <label htmlFor="confirm">Type it again</label>
        <input id="confirm" name="confirm" type="password" autoComplete="new-password" required />
      </div>
      <FormMessage error={state.error} />
      <SubmitButton pending={pending}>Save new password</SubmitButton>
    </form>
  );
}
