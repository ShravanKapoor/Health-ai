export type Rule = { bucket: string; max: number; windowSec: number };

/** Limits used across the app. Generous for real people, tight for scripts. */
export const RULES = {
  signInIp: { bucket: "signin-ip", max: 20, windowSec: 600 },
  signInEmail: { bucket: "signin-email", max: 8, windowSec: 600 },
  signUpIp: { bucket: "signup-ip", max: 5, windowSec: 3600 },
  resetIp: { bucket: "reset-ip", max: 5, windowSec: 3600 },
  resetEmail: { bucket: "reset-email", max: 3, windowSec: 3600 },
  foodSearch: { bucket: "food-search", max: 60, windowSec: 60 },
  writes: { bucket: "writes", max: 120, windowSec: 60 },
  export: { bucket: "export", max: 10, windowSec: 3600 },
  deleteAccount: { bucket: "delete-account", max: 5, windowSec: 3600 },
  ai: { bucket: "ai", max: 10, windowSec: 60 },
  wearableSync: { bucket: "wearable-sync", max: 6, windowSec: 600 },
  errorReport: { bucket: "error-report", max: 20, windowSec: 600 },
} satisfies Record<string, Rule>;

const buckets = new Map<string, { n: number; reset: number }>();

/** Fixed-window counter in this server instance's memory. Returns false once `max` is passed. */
export function memoryHit(key: string, max: number, windowSec: number, now = Date.now()) {
  if (buckets.size > 10_000) for (const [k, v] of buckets) if (v.reset <= now) buckets.delete(k);
  const b = buckets.get(key);
  if (!b || b.reset <= now) {
    buckets.set(key, { n: 1, reset: now + windowSec * 1000 });
    return true;
  }
  b.n += 1;
  return b.n <= max;
}
