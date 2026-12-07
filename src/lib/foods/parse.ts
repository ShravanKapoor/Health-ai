/** Turns a spoken or typed phrase like "two eggs and a banana" into items with amounts. */
const WORDS: Record<string, number> = {
  a: 1, an: 1, one: 1, single: 1, two: 2, couple: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  half: 0.5, quarter: 0.25, ek: 1, do: 2, teen: 3, char: 4, paanch: 5,
};
const FILLER = /\b(i|had|have|ate|eaten|drank|for|my|some|of|the|with|plus|also|just|today|breakfast|lunch|dinner|snacks?|cups?|bowls?|plates?|pieces?|glass(es)?|slices?|servings?|katori)\b/g;

export type Parsed = { text: string; qty: number; grams?: number };

export function parsePhrase(input: string): Parsed[] {
  return input
    .toLowerCase()
    .replace(/[.!?]/g, " ")
    .split(/,|\band\b|\bplus\b|\bwith\b|&|\+/)
    .map((part) => {
      let s = ` ${part.trim()} `;
      let qty = 1;
      let grams: number | undefined;
      const g = s.match(/(\d+(?:\.\d+)?)\s*(g|gm|gms|grams?|ml)\b/);
      if (g) { grams = Number(g[1]); s = s.replace(g[0], " "); }
      const half = s.match(/\b(\d+)\s+and\s+a\s+half\b|\b(one|a)\s+and\s+a\s+half\b/);
      const n = s.match(/\b(\d+(?:\.\d+)?)\b/);
      if (half) { qty = (Number(half[1]) || 1) + 0.5; s = s.replace(half[0], " "); }
      else if (n) { qty = Number(n[1]); s = s.replace(n[0], " "); }
      else {
        for (const [w, v] of Object.entries(WORDS)) {
          const re = new RegExp(`\\b${w}\\b`);
          if (re.test(s)) { qty = v; s = s.replace(re, " "); break; }
        }
      }
      if (/\bhalf\b/.test(s) && qty !== 0.5) { qty *= 0.5; s = s.replace(/\bhalf\b/, " "); }
      const text = s.replace(FILLER, " ").replace(/\s+/g, " ").trim().replace(/(?<=[a-z]{3})(es|s)$/, "");
      return { text, qty: Math.min(20, Math.max(0.25, qty)), grams };
    })
    .filter((p) => p.text.length >= 2);
}
