"use client";
import { useEffect } from "react";
import { sendClientError } from "@/lib/client-report";

/** Last-resort screen if the whole layout fails. Uses plain styles because the app's CSS may not have loaded. */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { sendClientError(error, error.digest); }, [error]);
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, sans-serif", display: "grid", placeItems: "center", minHeight: "100vh", margin: 0, background: "#061719", color: "#e8f5f0" }}>
        <main style={{ maxWidth: 480, padding: 24, textAlign: "center" }}>
          <h1>Health.AI hit a problem</h1>
          <p>Your saved data is safe. Please try again in a moment.</p>
          {error.digest && <p style={{ opacity: 0.7, fontSize: 14 }}>Reference: {error.digest}</p>}
          <button onClick={() => reset()} style={{ padding: "12px 20px", borderRadius: 12, border: 0, background: "#4fe0b0", color: "#04201a", fontWeight: 700, cursor: "pointer" }}>Try again</button>
        </main>
      </body>
    </html>
  );
}
