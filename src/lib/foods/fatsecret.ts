import "server-only";
import type { Food } from "./types";
import { round1 } from "./types";

/** FatSecret Platform (free Basic or Premier Free). Needs FATSECRET_CLIENT_ID / FATSECRET_CLIENT_SECRET and the server IPs allow-listed. */
export const fatsecretConfigured = () => Boolean(process.env.FATSECRET_CLIENT_ID && process.env.FATSECRET_CLIENT_SECRET);

let cached: { token: string; until: number } | null = null;
let blockedUntil = 0; // after an auth/IP failure, skip FatSecret for a while instead of slowing every search

async function token() {
  if (cached && cached.until > Date.now() + 60_000) return cached.token;
  const basic = Buffer.from(`${process.env.FATSECRET_CLIENT_ID}:${process.env.FATSECRET_CLIENT_SECRET}`).toString("base64");
  const res = await fetch("https://oauth.fatsecret.com/connect/token", {
    method: "POST",
    headers: { Authorization: `Basic ${basic}`, "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "client_credentials", scope: "basic" }),
    signal: AbortSignal.timeout(6000),
  });
  if (!res.ok) {
    blockedUntil = Date.now() + 10 * 60 * 1000;
    throw new Error(`fatsecret token ${res.status}: ${(await res.text()).slice(0, 160)}`);
  }
  const data = (await res.json()) as { access_token: string; expires_in: number };
  cached = { token: data.access_token, until: Date.now() + data.expires_in * 1000 };
  return cached.token;
}

/** Parses "Per 1 cup - Calories: 52kcal | Fat: 0.17g | Carbs: 13.81g | Protein: 0.26g". */
export function parseDescription(desc: string) {
  const m = desc.match(/^Per\s+(.+?)\s+-\s+Calories:\s*([\d.]+)\s*kcal\s*\|\s*Fat:\s*([\d.]+)g\s*\|\s*Carbs:\s*([\d.]+)g\s*\|\s*Protein:\s*([\d.]+)g/i);
  if (!m) return null;
  const serving = m[1].trim();
  const g = serving.match(/^([\d.]+)\s*g$/i);
  return { serving: serving.slice(0, 60), grams: g ? Number(g[1]) : undefined, kcal: Number(m[2]), fat: Number(m[3]), carbs: Number(m[4]), protein: Number(m[5]) };
}

export async function searchFatSecret(q: string): Promise<Food[]> {
  if (!fatsecretConfigured() || Date.now() < blockedUntil) return [];
  const res = await fetch("https://platform.fatsecret.com/rest/server.api", {
    method: "POST",
    headers: { Authorization: `Bearer ${await token()}`, "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ method: "foods.search", search_expression: q, format: "json", max_results: "10" }),
    signal: AbortSignal.timeout(6000),
  });
  if (!res.ok) throw new Error(`fatsecret ${res.status}`);
  const data = (await res.json()) as { foods?: { food?: unknown }; error?: { message?: string } };
  if (data.error) {
    // Codes 13/14/21 etc. are auth or IP allow-list problems: back off rather than retry on every keystroke.
    blockedUntil = Date.now() + 10 * 60 * 1000;
    throw new Error(`fatsecret: ${data.error.message ?? "error"}`);
  }
  const raw = data.foods?.food;
  const list = (Array.isArray(raw) ? raw : raw ? [raw] : []) as { food_id: string; food_name: string; brand_name?: string; food_description: string }[];
  const out: Food[] = [];
  for (const f of list) {
    const p = parseDescription(f.food_description ?? "");
    if (!p || p.kcal > 3000) continue;
    out.push({
      id: `fs:${f.food_id}`, name: String(f.food_name).slice(0, 120), brand: f.brand_name ? String(f.brand_name).slice(0, 80) : undefined,
      serving: p.serving, grams: p.grams, kcal: Math.round(p.kcal), protein: round1(p.protein), carbs: round1(p.carbs), fat: round1(p.fat), source: "fatsecret",
    });
  }
  return out;
}
