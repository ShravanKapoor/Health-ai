import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/logo";
import { CONTACT_LABEL, CONTACT_URL, LEGAL_UPDATED } from "@/lib/legal";

export const metadata: Metadata = { title: "Privacy policy" };

export default function Privacy() {
  return (
    <main className="wrap section prose-page">
      <Logo />
      <article className="glass prose">
        <h1>Privacy policy</h1>
        <p className="hint">Last updated {LEGAL_UPDATED}</p>
        <p>Health.AI is a free calorie and habit tracker. This page explains what we store, why, who helps us run the service, and the control you have. The short version: we store only what you enter, only you can see it, we never sell it, and you can download or delete it at any time.</p>

        <h2>What we collect</h2>
        <ul>
          <li><b>Account:</b> your email address and, if you sign in with Google, your Google name. Passwords are stored only as a secure hash by our sign-in provider; we never see them.</li>
          <li><b>Profile and goals:</b> name, year of birth, sex, height, starting weight, activity level, unit preference and the targets we work out from them.</li>
          <li><b>Your logs:</b> food entries, water, weight, and mood and energy check-ins, with the dates you log them.</li>
          <li><b>Activity:</b> if you connect a wearable, your daily steps and active calories.</li>
          <li><b>Reminders:</b> if you turn on reminders, the push address your browser gives us, your time zone and which reminders you want. Turning reminders off or deleting your account removes it.</li>
          <li><b>Technical data:</b> a sign-in cookie that keeps you logged in, a cookie that remembers your time zone, and short-lived server logs (IP address, page, time) that our host keeps for security and debugging. If something crashes we record the error and the page it happened on, never what you typed.</li>
        </ul>
        <p>We don&apos;t use advertising, tracking pixels or analytics cookies, and we don&apos;t sell or share your data for marketing.</p>

        <h2>Why we use it</h2>
        <ul>
          <li>To run your account and show your own dashboard, diary, progress and insights (this is the service you asked for).</li>
          <li>To keep the service secure: limiting repeated sign-in attempts, stopping abuse, and fixing errors.</li>
          <li>To send account emails you need, such as confirming your address or resetting your password. If you opt in, we also send a weekly summary of your own logs. We don&apos;t send newsletters or marketing.</li>
        </ul>
        <p>Weight, food and mood can count as health information. We process it only because you choose to enter it to use Health.AI, and you can delete it whenever you like.</p>

        <h2>Who can see it</h2>
        <p>Only you. Every record is tied to your account, and the database itself refuses to return one person&apos;s rows to anyone else (row-level security). These services help us run Health.AI and process data only to provide it:</p>
        <ul>
          <li><b>Supabase</b>: database and sign-in. Data is stored in Seoul, South Korea, encrypted at rest.</li>
          <li><b>Vercel</b>: hosts the website.</li>
          <li><b>USDA FoodData Central</b>, <b>FatSecret</b> and <b>Open Food Facts</b>: when you search for a food, the search words (never your account) are sent to them.</li>
          <li><b>Sentry</b>: receives crash reports (error and page only), if error monitoring is switched on.</li>
          <li><b>Brevo</b> or <b>Resend</b>: deliver the weekly report email, only if you turn it on. Every report has a one-click unsubscribe link.</li>
          <li><b>Your browser&apos;s push service</b> (for example Google or Apple): delivers reminder notifications, if you turn them on. It sees only the reminder text.</li>
          <li><b>Google Gemini</b>: only when you use an AI feature (see below).</li>
          <li><b>Google</b>: only if you choose &ldquo;Continue with Google&rdquo;, or connect Google Health to import steps and active calories (read-only; your Google access token is stored encrypted and you can disconnect at any time).</li>
        </ul>
        <p>Some of these providers are outside your country. They are bound by their own data-protection terms. </p>

        <h2>AI features</h2>
        <p>Meal photo logging, the coach chat and meal plans are optional. When you use them, the photo or text you send, plus a short summary of your targets and today&apos;s totals, goes to <b>Google Gemini</b> to produce the answer. Health.AI doesn&apos;t keep your photos. We use Gemini&apos;s free tier, under which Google may use what you send to improve its products and people at Google may review it, so please don&apos;t include anything you wouldn&apos;t want seen (faces, documents, personal details). Saved meal plans are stored in your account like your other logs.</p>

        <h2>How long we keep it</h2>
        <p>As long as you have an account. When you delete your account, your data is removed from the live database immediately. Encrypted backups, which exist so a fault can&apos;t wipe everyone&apos;s data, roll off within 90 days.</p>

        <h2>Your rights and controls</h2>
        <ul>
          <li><b>Download</b> everything we hold about you in <Link href="/dashboard/settings">Settings</Link> (a JSON file).</li>
          <li><b>Correct</b> your details by redoing onboarding or editing entries.</li>
          <li><b>Delete</b> your account and all your data in <Link href="/dashboard/settings">Settings</Link>.</li>
          <li>Ask us anything about your data, or object to how we use it, at <a href={CONTACT_URL}>{CONTACT_LABEL}</a>. You can also complain to your local data-protection authority.</li>
        </ul>

        <h2>Security</h2>
        <p>Connections are encrypted (HTTPS), passwords are hashed, the database enforces per-user access, sign-in attempts are rate-limited, and pages are protected with a strict content security policy. No system is perfectly secure; if we ever learn of a breach affecting your data we will tell you promptly.</p>

        <h2>Children</h2>
        <p>Health.AI is for people aged 16 and over. Calorie tracking isn&apos;t right for everyone; if you have, or have had, an eating disorder, please talk to a health professional first.</p>

        <h2>Changes</h2>
        <p>If we change this policy in a way that matters, we&apos;ll update the date above and tell you in the app before it takes effect.</p>

        <p className="hint">Health.AI gives general guidance, not medical advice. See also our <Link href="/terms">terms</Link>.</p>
        <Link href="/" className="btn">Back home</Link>
      </article>
    </main>
  );
}
