import { NextResponse, type NextRequest } from "next/server";
import { allow, RULES } from "@/lib/rate-limit";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { searchBuiltin } from "@/lib/foods/builtin";
import { searchOpenFoodFacts, searchUsda } from "@/lib/foods/online";
import { SOURCE_TRUST, type Food } from "@/lib/foods/types";
import { canonicalQuery, matchScore, tokens } from "@/lib/foods/fuzzy";
import { searchIfct } from "@/lib/foods/ifct-search";
import { fatsecretConfigured, searchFatSecret } from "@/lib/foods/fatsecret";

/** Food search: built-in dishes, IFCT 2017, USDA, FatSecret and Open Food Facts, ranked by match and source accuracy. */
export async function GET(req: NextRequest) {
  if (!isSupabaseConfigured) return NextResponse.json({ error: "Not configured." }, { status: 503 });
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  if (!(await allow(supabase, RULES.foodSearch, { userId: String(data.claims.sub) })))
    return NextResponse.json({ error: "Too many searches. Wait a minute and try again." }, { status: 429, headers: { "Retry-After": "60" } });

  const q = (req.nextUrl.searchParams.get("q") ?? "").replace(/\s+/g, " ").trim().slice(0, 60);
  if (q.length < 2) return NextResponse.json({ foods: [], sources: [] });

  const local = searchBuiltin(q, 8);
  const ifct = searchIfct(q, 6);
  const settle = async (p: Promise<Food[]>) => { try { return await p; } catch (e) { console.error("[foods]", (e as Error).message.slice(0, 160)); return null; } };
  const online = canonicalQuery(q);
  const [usda, fs, off] = await Promise.all([settle(searchUsda(online)), settle(searchFatSecret(online)), settle(searchOpenFoodFacts(online))]);

  // Rank: how well the name matches (fuzzy) blended with how trustworthy the source is.
  const words = tokens(q);
  const scored = [...local, ...ifct, ...(usda ?? []), ...(fs ?? []), ...(off ?? [])].map((f, i) => {
    const rel = matchScore(words, tokens(`${f.name} ${f.brand ?? ""}`));
    const base = f.source === "builtin" ? 0.15 : 0; // curated dishes with real servings win ties
    return { f, i, score: rel * 0.65 + SOURCE_TRUST[f.source] * 0.35 + base - (rel === 0 ? 0.3 : 0) };
  });
  scored.sort((a, b) => b.score - a.score || a.i - b.i);

  const seen = new Set<string>();
  const foods: Food[] = [];
  for (const { f } of scored) {
    const key = `${f.name.toLowerCase()}|${(f.brand ?? "").toLowerCase()}|${f.kcal}`;
    if (seen.has(key)) continue;
    seen.add(key);
    foods.push(f);
    if (foods.length >= 30) break;
  }
  return NextResponse.json(
    { foods, offline: [usda === null && "USDA", fatsecretConfigured() && fs === null && "FatSecret", off === null && "Open Food Facts"].filter(Boolean), fatsecret: !!fs?.length },
    { headers: { "Cache-Control": "private, max-age=300" } },
  );
}
