import Link from "next/link";
import { Logo } from "@/components/logo";

export function SiteNav() {
  return (
    <header className="site-nav-wrap">
      <nav className="site-nav glass" aria-label="Main">
        <Logo />
        <div className="site-links">
          <a href="#demo">Try it</a>
          <a href="#how">How it works</a>
          <a href="#features">Features</a>
        </div>
        <div className="site-cta">
          <Link href="/login" className="btn">Log in</Link>
          <Link href="/signup" className="btn btn-primary">Get started</Link>
        </div>
      </nav>
    </header>
  );
}
