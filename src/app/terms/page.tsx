import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/logo";
import { CONTACT_LABEL, CONTACT_URL, LEGAL_UPDATED } from "@/lib/legal";

export const metadata: Metadata = { title: "Terms of use" };

export default function Terms() {
  return (
    <main className="wrap section prose-page">
      <Logo />
      <article className="glass prose">
        <h1>Terms of use</h1>
        <p className="hint">Last updated {LEGAL_UPDATED}</p>
        <p>By creating an account or using Health.AI you agree to these terms. If you don&apos;t agree, please don&apos;t use the service.</p>

        <h2>Not medical advice</h2>
        <p>Health.AI gives general nutrition and habit information based on standard formulas and what you log. It is not a medical device and does not diagnose, treat or prevent any condition. Calorie targets are estimates. Talk to a doctor or registered dietitian before making big changes to your diet or exercise, especially if you are pregnant, under 18, have a medical condition, or have a history of disordered eating. In an emergency, contact local emergency services.</p>

        <h2>Who can use it</h2>
        <p>You must be at least 16 years old. You&apos;re responsible for keeping your password safe and for activity on your account. Use a real email address so you can recover your account.</p>

        <h2>Fair use</h2>
        <p>Please don&apos;t:</p>
        <ul>
          <li>try to access other people&apos;s accounts or data, or probe, scan or attack the service;</li>
          <li>send automated or bulk traffic, scrape the food search, or work around rate limits;</li>
          <li>upload anything unlawful, harmful or that you don&apos;t have the right to share;</li>
          <li>use Health.AI to harm yourself or anyone else.</li>
        </ul>
        <p>We may limit, suspend or close accounts that break these rules.</p>

        <h2>Your content</h2>
        <p>What you log is yours. You give us permission to store and process it only to run Health.AI for you. You can download or delete it at any time in <Link href="/dashboard/settings">Settings</Link>. See the <Link href="/privacy">privacy policy</Link> for details.</p>

        <h2>Food data</h2>
        <p>Food search results come from the Indian Food Composition Tables (IFCT 2017), USDA FoodData Central, FatSecret, Open Food Facts (available under the Open Database License) and our own list. Nutrition values can be wrong or out of date; check labels where it matters.</p>

        <h2>Availability</h2>
        <p>Health.AI is free and runs on free hosting plans. We work hard to keep it up and to protect your data with daily backups, but we can&apos;t promise it will always be available or error-free, and features may change. We&apos;ll give notice in the app before shutting the service down so you can download your data.</p>

        <h2>Liability</h2>
        <p>Health.AI is provided &ldquo;as is&rdquo;, without warranties of any kind, to the extent the law allows. We aren&apos;t liable for indirect or consequential losses, or for decisions you make based on the app. Nothing here limits rights you have under consumer law that can&apos;t be limited.</p>

        <h2>Changes and contact</h2>
        <p>We may update these terms; we&apos;ll change the date above and tell you in the app if the change matters. Questions: <a href={CONTACT_URL}>{CONTACT_LABEL}</a>.</p>

        <Link href="/" className="btn">Back home</Link>
      </article>
    </main>
  );
}
