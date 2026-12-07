import Link from "next/link";
import { DeleteAccount } from "./delete-account";

export function SettingsView({ email, joined }: { email: string; joined: string | null }) {
  return (
    <div className="page settings">
      <header className="page-head">
        <div><p className="hint">Settings</p><h1>Your account and data</h1></div>
      </header>

      <section className="glass settings-card">
        <h2>Account</h2>
        <dl className="settings-list">
          <div><dt>Email</dt><dd>{email}</dd></div>
          {joined && <div><dt>Member since</dt><dd>{joined}</dd></div>}
        </dl>
        <p className="hint">To change your password, log out and use &ldquo;Forgot password&rdquo; on the login page.</p>
      </section>

      <section className="glass settings-card">
        <h2>Download my data</h2>
        <p>Get a copy of everything Health.AI stores about you: your profile, goals, and every food, water, weight and mood entry, meal plan and reminder setting, as one JSON file you can keep or move elsewhere.</p>
        <a className="btn btn-primary" href="/api/account/export" download>Download my data</a>
      </section>

      <section className="glass settings-card danger-zone">
        <h2>Delete my account</h2>
        <p>This permanently removes your account and all of your logs straight away. It can&apos;t be undone, and we can&apos;t recover it for you, so download your data first if you might want it.</p>
        <DeleteAccount />
      </section>

      <p className="hint">Read our <Link href="/privacy">privacy policy</Link> and <Link href="/terms">terms</Link>.</p>
    </div>
  );
}
