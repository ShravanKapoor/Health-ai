import "server-only";
import { randomUUID } from "node:crypto";

/**
 * Sends an error to Sentry (free Developer plan) using its plain HTTP API, so the
 * app needs no SDK. Does nothing until SENTRY_DSN is set. Never sends cookies,
 * headers, form data or anything a person typed: only the error and the page path.
 */
export type ErrorReport = {
  message: string;
  type?: string;
  stack?: string;
  path?: string;
  source: "server" | "client";
  digest?: string;
  tags?: Record<string, string>;
};

function parseDsn(dsn: string) {
  try {
    const u = new URL(dsn);
    const project = u.pathname.replace(/^\//, "");
    if (!u.username || !/^\d+$/.test(project)) return null;
    return { key: u.username, url: `${u.protocol}//${u.host}/api/${project}/envelope/` };
  } catch {
    return null;
  }
}

const clip = (s: string | undefined, n: number) => (s ? s.slice(0, n) : undefined);
/** Strips query strings, which can carry tokens or codes. */
const cleanPath = (p?: string) => clip(p?.split("?")[0], 200);

export async function reportError(r: ErrorReport) {
  console.error(`[${r.source}] ${r.type ?? "Error"}: ${r.message}`, r.digest ? `(digest ${r.digest})` : "");
  const dsn = process.env.SENTRY_DSN;
  const target = dsn ? parseDsn(dsn) : null;
  if (!target) return;

  const eventId = randomUUID().replace(/-/g, "");
  const event = {
    event_id: eventId,
    timestamp: Date.now() / 1000,
    platform: "javascript",
    level: "error",
    environment: process.env.VERCEL_ENV ?? process.env.NODE_ENV,
    release: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 12),
    transaction: cleanPath(r.path),
    tags: { source: r.source, ...(r.digest ? { digest: r.digest } : {}), ...r.tags },
    exception: { values: [{ type: clip(r.type, 100) ?? "Error", value: clip(r.message, 1000) }] },
    extra: r.stack ? { stack: clip(r.stack, 4000) } : undefined,
  };
  const body = [JSON.stringify({ event_id: eventId, sent_at: new Date().toISOString() }), JSON.stringify({ type: "event" }), JSON.stringify(event)].join("\n");
  try {
    await fetch(`${target.url}?sentry_key=${target.key}&sentry_version=7`, {
      method: "POST",
      headers: { "Content-Type": "application/x-sentry-envelope" },
      body,
      signal: AbortSignal.timeout(3000),
    });
  } catch {
    // Monitoring must never break the app.
  }
}
