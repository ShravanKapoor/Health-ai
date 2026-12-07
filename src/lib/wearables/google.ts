import "server-only";
import { addDays } from "../day";

export const SCOPE = "https://www.googleapis.com/auth/googlehealth.activity_and_fitness.readonly";
export const googleHealthConfigured = () => Boolean(process.env.GOOGLE_HEALTH_CLIENT_ID && process.env.GOOGLE_HEALTH_CLIENT_SECRET && process.env.TOKEN_ENCRYPTION_KEY);

export async function exchangeCode(code: string, redirectUri: string) {
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ code, client_id: process.env.GOOGLE_HEALTH_CLIENT_ID!, client_secret: process.env.GOOGLE_HEALTH_CLIENT_SECRET!, redirect_uri: redirectUri, grant_type: "authorization_code" }),
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) throw new Error(`token ${res.status}`);
  return (await res.json()) as { access_token: string; refresh_token?: string; scope?: string };
}

export async function accessToken(refresh: string) {
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ refresh_token: refresh, client_id: process.env.GOOGLE_HEALTH_CLIENT_ID!, client_secret: process.env.GOOGLE_HEALTH_CLIENT_SECRET!, grant_type: "refresh_token" }),
    signal: AbortSignal.timeout(10000),
  });
  if (res.status === 400 || res.status === 401) throw Object.assign(new Error("revoked"), { revoked: true });
  if (!res.ok) throw new Error(`refresh ${res.status}`);
  return ((await res.json()) as { access_token: string }).access_token;
}

const civil = (day: string) => {
  const [y, m, d] = day.split("-").map(Number);
  return { date: { year: y, month: m, day: d }, time: { hours: 0, minutes: 0, seconds: 0, nanos: 0 } };
};

/** First number inside a rollup value object, e.g. { countSum: "3822" } or { kcalSum: 412.5 }. */
export function firstNumber(v: unknown): number | null {
  if (v == null) return null;
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "string" && v.trim() !== "" && Number.isFinite(Number(v))) return Number(v);
  if (typeof v === "object") for (const x of Object.values(v as object)) { const n = firstNumber(x); if (n !== null) return n; }
  return null;
}

/** Daily totals for one data type over [from, to] inclusive. Returns day -> value. */
export async function dailyRollup(token: string, dataType: "steps" | "active-energy-burned", from: string, to: string) {
  const res = await fetch(`https://health.googleapis.com/v4/users/me/dataTypes/${dataType}/dataPoints:dailyRollUp`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ range: { start: civil(from), end: civil(addDays(to, 1)) }, windowSizeDays: 1, pageSize: 90 }),
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`${dataType} ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const data = (await res.json()) as { rollupDataPoints?: Record<string, unknown>[] };
  const out = new Map<string, number>();
  for (const p of data.rollupDataPoints ?? []) {
    const d = (p.civilStartTime as { date?: { year: number; month: number; day: number } })?.date;
    if (!d) continue;
    const day = `${d.year}-${String(d.month).padStart(2, "0")}-${String(d.day).padStart(2, "0")}`;
    const key = Object.keys(p).find((k) => k !== "civilStartTime" && k !== "civilEndTime");
    const n = key ? firstNumber(p[key]) : null;
    if (n !== null) out.set(day, Math.round(n));
  }
  return out;
}
