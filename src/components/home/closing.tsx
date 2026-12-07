import Link from "next/link";
import { Logo } from "@/components/logo";

export function Closing() {
  return (
    <>
      <section className="wrap section">
        <div className="cta glass">
          <div>
            <h2>Your first day takes two minutes to set up</h2>
            <p className="hint">Tell us your height, weight and goal. We work out your calories and macros, and you start logging.</p>
          </div>
          <Link href="/signup" className="btn btn-primary">Create my free account</Link>
        </div>
      </section>
      <footer className="wrap footer">
        <Logo />
        <p className="hint">Health.AI gives general nutrition guidance, not medical advice. Talk to a doctor before big changes to your diet.</p>
        <nav aria-label="Footer" className="footer-links">
          <Link href="/login">Log in</Link>
          <Link href="/signup">Sign up</Link>
          <Link href="/privacy">Privacy</Link>
          <Link href="/terms">Terms</Link>
        </nav>
      </footer>
    </>
  );
}
