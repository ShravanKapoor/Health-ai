import Link from "next/link";
import { Logo } from "@/components/logo";

export default function NotFound() {
  return (
    <main className="wrap section prose-page">
      <Logo />
      <article className="glass prose">
        <h1>Page not found</h1>
        <p>That page doesn&apos;t exist or has moved.</p>
        <div className="row-actions">
          <Link className="btn btn-primary" href="/">Home</Link>
          <Link className="btn" href="/dashboard">Go to Today</Link>
        </div>
      </article>
    </main>
  );
}
