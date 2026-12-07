let sent = 0;

/** Posts a browser error to /api/report-error. At most 5 per page load. */
export function sendClientError(error: unknown, digest?: string) {
  if (sent >= 5 || typeof window === "undefined") return;
  sent += 1;
  const e = error instanceof Error ? error : new Error(typeof error === "string" ? error : "Unknown error");
  const body = JSON.stringify({ message: e.message.slice(0, 1000), type: e.name.slice(0, 100), stack: e.stack?.slice(0, 4000), path: location.pathname.slice(0, 300), digest });
  try {
    if (!navigator.sendBeacon?.("/api/report-error", new Blob([body], { type: "application/json" })))
      fetch("/api/report-error", { method: "POST", body, headers: { "Content-Type": "application/json" }, keepalive: true }).catch(() => {});
  } catch {}
}
