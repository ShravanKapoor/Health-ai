"use client";
import { motion } from "motion/react";
import { Logo } from "@/components/logo";
import { signInWithGoogle } from "@/app/(auth)/actions";

/** Floating glass card used by every sign-in screen. */
export function AuthShell({ title, subtitle, children, aside }: { title: string; subtitle?: string; children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <main className="auth">
      <div className="auth-top"><Logo /></div>
      <motion.section
        className="auth-card glass glass-strong"
        initial={{ opacity: 0, y: 40, scale: 0.96, rotateX: 8 }}
        animate={{ opacity: 1, y: 0, scale: 1, rotateX: 0 }}
        transition={{ type: "spring", stiffness: 90, damping: 16 }}
        style={{ transformPerspective: 1000 }}
      >
        <h1>{title}</h1>
        {subtitle && <p className="hint">{subtitle}</p>}
        {children}
      </motion.section>
      {aside && <motion.div className="auth-aside" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }}>{aside}</motion.div>}
    </main>
  );
}

/** Error box that shakes each time a new error arrives. */
export function FormMessage({ error, ok }: { error?: string; ok?: string }) {
  if (ok) return <motion.p className="notice ok" role="status" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }}>{ok}</motion.p>;
  if (!error) return null;
  return (
    <motion.p key={error} className="notice error" role="alert" initial={{ x: 0 }} animate={{ x: [0, -10, 10, -6, 6, 0] }} transition={{ duration: 0.4 }}>
      {error}
    </motion.p>
  );
}

export function SubmitButton({ pending, children }: { pending: boolean; children: React.ReactNode }) {
  return (
    <motion.button type="submit" className="btn btn-primary" disabled={pending} whileTap={{ scale: 0.97 }}>
      {pending ? <span className="spinner" aria-hidden="true" /> : null}
      {pending ? "Please wait" : children}
    </motion.button>
  );
}

/** Shown only once Google is switched on in Supabase and NEXT_PUBLIC_GOOGLE_AUTH=on is set. */
export const googleEnabled = process.env.NEXT_PUBLIC_GOOGLE_AUTH === "on";

export function GoogleButton({ next }: { next?: string }) {
  if (!googleEnabled) return null;
  return (
    <form action={signInWithGoogle}>
      <input type="hidden" name="next" value={next ?? "/dashboard"} />
      <button className="btn google" type="submit">
        <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>
        Continue with Google
      </button>
    </form>
  );
}
