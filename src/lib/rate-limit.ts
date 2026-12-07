import "server-only";
import { createHmac } from "node:crypto";
import { headers } from "next/headers";
import type { SupabaseClient } from "@supabase/supabase-js";
import { memoryHit, type Rule } from "./rate-limit-core";

export { RULES, type Rule } from "./rate-limit-core";

/** The visitor's IP as Vercel reports it (Vercel overwrites these headers, so they can't be spoofed there). */
export async function clientIp() {
  const h = await headers();
  return (h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0] ?? "unknown").trim().slice(0, 64);
}

/** An unguessable key for a signed-out identity (IP or email), or null when no secret is set. */
function anonKey(raw: string) {
  const secret = process.env.RATE_LIMIT_SECRET;
  if (!secret || secret.length < 16) return null;
  return createHmac("sha256", secret).update(raw).digest("base64url").slice(0, 43);
}

/**
 * True while the caller is under the limit. Two layers:
 * 1. an in-memory counter on this server instance (instant, catches bursts);
 * 2. a shared counter in Postgres (works across all instances).
 * If the database check fails (for example before migration 0003 runs), we let the request through.
 */
export async function allow(supabase: SupabaseClient, rule: Rule, who: { userId: string } | { anon: string }): Promise<boolean> {
  const id = "userId" in who ? `u:${who.userId}` : `a:${who.anon}`;
  if (!memoryHit(`${rule.bucket}:${id}`, rule.max, rule.windowSec)) return false;

  let clientKey: string | null = null;
  if ("anon" in who) {
    clientKey = anonKey(who.anon);
    if (!clientKey) return true; // memory-only without RATE_LIMIT_SECRET
  }
  const { data, error } = await supabase.rpc("rate_limit_hit", {
    bucket: rule.bucket, max_hits: rule.max, window_seconds: rule.windowSec, client_key: clientKey,
  });
  if (error) {
    if (error.code !== "PGRST202") console.error("[rate-limit] check failed", error.code, error.message);
    return true;
  }
  return data !== false;
}
