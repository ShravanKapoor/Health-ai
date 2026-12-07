"use client";
import { useEffect } from "react";
import Link from "next/link";
import { sendClientError } from "@/lib/client-report";

/** Shown when a page crashes. Nothing you've saved is lost: entries are stored as soon as you add them. */
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { sendClientError(error, error.digest); }, [error]);
  return (
    <main className="wrap section prose-page">
      <article className="glass prose" role="alert">
        <h1>Something went wrong</h1>
        <p>This page hit an error. Everything you saved before this is safe. Try again, and if it keeps happening, come back in a few minutes.</p>
        {error.digest && <p className="hint">Error reference: {error.digest}</p>}
        <div className="row-actions">
          <button className="btn btn-primary" onClick={() => reset()}>Try again</button>
          <Link className="btn" href="/dashboard">Go to Today</Link>
        </div>
      </article>
    </main>
  );
}
