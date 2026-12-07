/** Forgiving matching for food names: Indian spelling variants, phonetic folding and small typos. */

// Whole-word spellings that mean the same food. Left side is folded to the right side.
const VARIANTS: Record<string, string> = {
  pratha: "paratha", prantha: "paratha", parantha: "paratha", paratha: "paratha", parotha: "paratha", prata: "paratha", parata: "paratha", paronthe: "paratha", parathe: "paratha", parathas: "paratha",
  chapati: "roti", chapatti: "roti", chapathi: "roti", chappati: "roti", phulka: "roti", fulka: "roti", rotis: "roti", chapatis: "roti",
  dhal: "dal", daal: "dal", dhaal: "dal", lentil: "dal", lentils: "dal",
  gobhi: "gobi", gobee: "gobi", cauliflower: "gobi", phool: "gobi",
  alu: "aloo", aaloo: "aloo", potato: "aloo", potatoes: "aloo", batata: "aloo",
  panir: "paneer", paneer: "paneer", cottage: "paneer",
  channa: "chana", chhole: "chole", cholay: "chole", chholey: "chole", chickpea: "chana", chickpeas: "chana",
  sabji: "sabzi", subzi: "sabzi", subji: "sabzi", sabjee: "sabzi", bhaji: "sabzi", bhaaji: "sabzi",
  biriyani: "biryani", briyani: "biryani", biriani: "biryani", buriyani: "biryani",
  dosai: "dosa", dosha: "dosa", thosai: "dosa", idly: "idli", idlis: "idli",
  wada: "vada", vadai: "vada", vadas: "vada",
  khichri: "khichdi", khichadi: "khichdi", kitchdi: "khichdi", khichuri: "khichdi",
  pakoda: "pakora", pakodi: "pakora", bhajiya: "pakora", bhajji: "pakora", pakoras: "pakora",
  poori: "puri", puris: "puri", pooris: "puri",
  halva: "halwa", halua: "halwa", laddu: "ladoo", laddoo: "ladoo", ladu: "ladoo",
  dahi: "curd", yoghurt: "curd", yogurt: "curd", chaas: "buttermilk", chhaas: "buttermilk", mattha: "buttermilk",
  chai: "tea", chay: "tea", kaapi: "coffee", kapi: "coffee",
  anda: "egg", eggs: "egg", ande: "egg", murg: "chicken", murgh: "chicken", chikan: "chicken",
  machli: "fish", macchi: "fish", jhinga: "prawn", prawns: "prawn", shrimp: "prawn",
  gosht: "mutton", lamb: "mutton", goat: "mutton",
  bhindi: "okra", lady: "okra", baingan: "brinjal", eggplant: "brinjal", begun: "brinjal",
  matar: "peas", mutter: "peas", mattar: "peas", palak: "spinach", saag: "spinach",
  chawal: "rice", bhaat: "rice", bhat: "rice",
  manchuriyan: "manchurian", momo: "momos", noodle: "noodles", maggie: "maggi",
  sandwhich: "sandwich", sandwitch: "sandwich", omlette: "omelette", omlet: "omelette", omelet: "omelette",
  kela: "banana", seb: "apple", aam: "mango", santra: "orange", angoor: "grapes",
  rajmah: "rajma", rajmaa: "rajma", kadhai: "kadai", karahi: "kadai", kadhi: "kadhi",
  tikki: "tikki", tikkis: "tikki", samosas: "samosa", jalebis: "jalebi",
};

const FILLER = new Set(["a", "an", "the", "of", "with", "and", "plain", "homemade", "home", "made", "style", "indian", "1", "one", "piece", "pieces", "bowl", "plate", "cup", "glass"]);

/** Phonetic folding so "dhal", "daal" and "dal" look alike. */
export function fold(word: string) {
  return word
    .replace(/(.)\1+/g, "$1") // doubled letters
    .replace(/aa/g, "a").replace(/ee/g, "i").replace(/oo/g, "u")
    .replace(/([bcdgjkpt])h/g, "$1") // aspirated consonants: bh, dh, kh, th, ...
    .replace(/w/g, "v").replace(/z/g, "j").replace(/q/g, "k")
    .replace(/y$/, "i")
    .replace(/(?<=\w{3})(es|s)$/, ""); // plurals
}

export function tokens(s: string) {
  return s
    .toLowerCase()
    .normalize("NFKD").replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w && !FILLER.has(w))
    .map((w) => fold(VARIANTS[w] ?? w));
}

/** Damerau–Levenshtein distance with an early exit. */
export function distance(a: string, b: string, max = 2) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const d: number[][] = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    let rowMin = Infinity;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      rowMin = Math.min(rowMin, d[i][j]);
    }
    if (rowMin > max) return max + 1;
  }
  return d[a.length][b.length];
}

/** How well one query word matches one name word: 1 exact, 0.8 prefix, 0.6 typo, 0 none. */
export function wordScore(q: string, w: string) {
  if (q === w) return 1;
  if (q.length >= 3 && w.startsWith(q)) return 0.85;
  if (q.length >= 5 && q.startsWith(w) && w.length >= 4) return 0.7;
  const allowed = q.length >= 8 ? 2 : q.length >= 5 ? 1 : 0;
  if (allowed && q[0] === w[0] && distance(q, w, allowed) <= allowed) return 0.6;
  return 0;
}

/** Scores a food's tokens against the query's tokens. Every query word must land somewhere, or the score is 0. */
export function matchScore(query: string[], name: string[]) {
  if (!query.length) return 0;
  let total = 0;
  for (const q of query) {
    let best = 0;
    for (const w of name) best = Math.max(best, wordScore(q, w));
    if (best === 0) return 0;
    total += best;
  }
  // Prefer names that are mostly made of what was typed ("Gobi paratha" over "Gobi paratha with butter").
  return total / query.length + 0.15 * (query.length / Math.max(name.length, query.length));
}

/** The query with known spelling variants swapped for their common form, for the online databases. */
export function canonicalQuery(q: string) {
  return q.toLowerCase().replace(/[a-z]+/g, (w) => {
    const v = VARIANTS[w];
    return v && !["aloo", "gobi", "roti", "dal", "paneer", "chana", "chole", "sabzi", "curd", "egg", "chicken", "tea", "rice"].includes(v) ? v : w;
  });
}
