import "server-only";
import type { Food } from "./types";
import { round1 } from "./types";

const UA = "Health.AI/0.1 (https://github.com/ShravanKapoor/Health-ai)";
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : typeof v === "string" && v.trim() !== "" && Number.isFinite(Number(v)) ? Number(v) : NaN);
const clean = (s: unknown, max: number) => (typeof s === "string" ? s.replace(/\s+/g, " ").trim().slice(0, max) : "");

/** Open Food Facts: free, no key. Values are per 100 g, so one serving = 100 g. */
export async function searchOpenFoodFacts(q: string): Promise<Food[]> {
  const url = new URL("https://world.openfoodfacts.org/cgi/search.pl");
  url.search = new URLSearchParams({
    search_terms: q, search_simple: "1", action: "process", json: "1", page_size: "12",
    fields: "code,product_name,brands,nutriments",
  }).toString();
  const res = await fetch(url, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(5000), next: { revalidate: 86400 } });
  if (!res.ok) return [];
  const data = (await res.json()) as { products?: Record<string, unknown>[] };
  const out: Food[] = [];
  for (const p of data.products ?? []) {
    const n = (p.nutriments ?? {}) as Record<string, unknown>;
    const kcal = num(n["energy-kcal_100g"]);
    const name = clean(p.product_name, 120);
    if (!name || !Number.isFinite(kcal) || kcal <= 0 || kcal > 900) continue;
    out.push({
      id: `off:${clean(p.code, 40)}`,
      name,
      brand: clean(p.brands, 80).split(",")[0] || undefined,
      serving: "100 g",
      grams: 100,
      kcal: Math.round(kcal),
      protein: round1(num(n.proteins_100g) || 0),
      carbs: round1(num(n.carbohydrates_100g) || 0),
      fat: round1(num(n.fat_100g) || 0),
      source: "off",
    });
  }
  return out;
}

/** USDA FoodData Central: free key (DEMO_KEY works for light use). Values per 100 g. */
export async function searchUsda(q: string): Promise<Food[]> {
  const key = process.env.USDA_API_KEY || "DEMO_KEY";
  // POST with a JSON body: the GET form rejects "Survey (FNDDS)" in the query string.
  const res = await fetch(`https://api.nal.usda.gov/fdc/v1/foods/search?api_key=${encodeURIComponent(key)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query: q, pageSize: 10, dataType: ["Foundation", "SR Legacy", "Survey (FNDDS)"] }),
    signal: AbortSignal.timeout(5000),
  });
  if (!res.ok) return [];
  const data = (await res.json()) as { foods?: { fdcId: number; description: string; foodNutrients?: { nutrientNumber?: string; nutrientName?: string; unitName?: string; value?: number }[] }[] };
  const out: Food[] = [];
  for (const f of data.foods ?? []) {
    const get = (numId: string) => f.foodNutrients?.find((x) => x.nutrientNumber === numId)?.value ?? NaN;
    let kcal = get("208");
    if (!Number.isFinite(kcal)) kcal = f.foodNutrients?.find((x) => x.nutrientName?.startsWith("Energy") && x.unitName === "KCAL")?.value ?? NaN;
    const name = clean(f.description, 120);
    if (!name || !Number.isFinite(kcal) || kcal < 0 || kcal > 900) continue;
    out.push({
      id: `usda:${f.fdcId}`,
      name: name.charAt(0) + name.slice(1).toLowerCase(),
      serving: "100 g",
      grams: 100,
      kcal: Math.round(kcal),
      protein: round1(get("203") || 0),
      carbs: round1(get("205") || 0),
      fat: round1(get("204") || 0),
      source: "usda",
    });
  }
  return out;
}

/** Open Food Facts product by barcode. Uses the pack's serving size when it has one. */
export async function lookupBarcode(code: string): Promise<Food | null> {
  const url = `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json?fields=code,product_name,brands,nutriments,serving_size,serving_quantity`;
  const res = await fetch(url, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(6000), next: { revalidate: 86400 } });
  if (!res.ok) return null;
  const data = (await res.json()) as { status?: number; product?: Record<string, unknown> };
  const p = data.product;
  if (!p || data.status === 0) return null;
  const n = (p.nutriments ?? {}) as Record<string, unknown>;
  const kcal100 = num(n["energy-kcal_100g"]);
  const name = clean(p.product_name, 120);
  if (!name || !Number.isFinite(kcal100)) return null;
  const sq = num(p.serving_quantity);
  const grams = Number.isFinite(sq) && sq > 0 && sq <= 1000 ? sq : 100;
  const f = grams / 100;
  return {
    id: `off:${clean(p.code, 40) || code}`,
    name,
    brand: clean(p.brands, 80).split(",")[0] || undefined,
    serving: grams === 100 ? "100 g" : clean(p.serving_size, 60) || `${grams} g`,
    grams,
    kcal: Math.round(kcal100 * f),
    protein: round1((num(n.proteins_100g) || 0) * f),
    carbs: round1((num(n.carbohydrates_100g) || 0) * f),
    fat: round1((num(n.fat_100g) || 0) * f),
    source: "off",
  };
}
