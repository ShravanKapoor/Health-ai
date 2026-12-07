import type { Metadata } from "next";
import { Logo } from "@/components/logo";
import { BackOnline } from "@/components/pwa";

export const metadata: Metadata = { title: "Offline" };

export default function Offline() {
  return (
    <main className="auth">
      <div className="auth-top"><Logo /></div>
      <section className="auth-card glass glass-strong">
        <h1>You&apos;re offline</h1>
        <p className="hint">Health.AI needs a connection to load your diary. Your logs are safe in the cloud. Reconnect and this page will refresh.</p>
        <a className="btn btn-primary" href="/dashboard">Try again</a>
      </section>
      <BackOnline />
    </main>
  );
}
