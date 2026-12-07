import "server-only";


import { IFCT } from "./ifct";
import { matchScore, tokens } from "./fuzzy";
import type { Food } from "./types";

const INDEX = IFCT.map(([code, name, aliases, kcal, protein, carbs, fat]) => ({
  food: { id: `ifct:${code}`, name, brand: "IFCT 2017", serving: "100 g", grams: 100, kcal, protein, carbs, fat, source: "ifct" } as Food,
  tokens: [...new Set(tokens(`${name} ${aliases}`))],
}));

/** IFCT 2017 raw ingredients (per 100 g), fuzzy matched. */
export function searchIfct(q: string, limit = 6): (Food & { score: number })[] {
  const words = tokens(q);
  if (!words.length) return [];
  return INDEX.map((x) => ({ ...x.food, score: matchScore(words, x.tokens) }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}
