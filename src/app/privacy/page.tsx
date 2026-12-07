import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/logo";

export const metadata: Metadata = { title: "Privacy" };

export default function Privacy() {
  return (
    <main className="wrap section prose-page">
      <Logo />
      <article className="glass prose">
        <h1>Privacy</h1>
        <p>Health.AI stores only what you enter: your profile, goals and logs. Each record is tied to your account, and the database itself blocks anyone else from reading it.</p>
        <h2>What we collect</h2>
        <ul>
          <li>Your email address, to sign you in.</li>
          <li>Your name, age, sex, height, weight and activity level, to work out your targets.</li>
          <li>The food, water and weight you log.</li>
        </ul>
        <h2>AI features</h2>
        <p>When AI logging arrives, photos and text you choose to analyse are sent to a third-party AI service. Free AI services may use that content to improve their products, so we will ask before you use it, and we remove location data from photos first.</p>
        <h2>Your choices</h2>
        <p>Settings will let you export your data or delete your account, which removes all your records. Both arrive in the next update.</p>
        <p className="hint">Health.AI gives general guidance, not medical advice.</p>
        <Link href="/" className="btn">Back home</Link>
      </article>
    </main>
  );
}
