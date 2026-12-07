import type { Food } from "./types";

/**
 * Common foods with typical values per serving, rounded from USDA FoodData
 * Central and common Indian food composition figures. They give instant
 * results with no network call; online databases fill in the rest.
 */
const RAW: [name: string, serving: string, grams: number, kcal: number, protein: number, carbs: number, fat: number, aliases?: string][] = [
  ["Banana", "1 medium (118 g)", 118, 105, 1.3, 27, 0.4],
  ["Apple", "1 medium (182 g)", 182, 95, 0.5, 25, 0.3],
  ["Orange", "1 medium (131 g)", 131, 62, 1.2, 15.4, 0.2],
  ["Mango", "1 cup sliced (165 g)", 165, 99, 1.4, 24.7, 0.6, "aam"],
  ["Grapes", "1 cup (151 g)", 151, 104, 1.1, 27.3, 0.2],
  ["Egg, boiled", "1 large (50 g)", 50, 78, 6.3, 0.6, 5.3, "anda"],
  ["Egg omelette", "2 eggs with oil (130 g)", 130, 190, 13, 1.5, 15, "omelet"],
  ["Chicken breast, grilled", "100 g", 100, 165, 31, 0, 3.6],
  ["Chicken curry", "1 bowl (200 g)", 200, 280, 25, 8, 16],
  ["Butter chicken", "1 bowl (200 g)", 200, 440, 28, 12, 31, "murgh makhani"],
  ["Fish curry", "1 bowl (200 g)", 200, 250, 24, 7, 14],
  ["Paneer", "100 g", 100, 265, 18, 3.6, 20],
  ["Paneer butter masala", "1 bowl (200 g)", 200, 420, 16, 14, 34],
  ["Palak paneer", "1 bowl (200 g)", 200, 290, 14, 10, 22],
  ["Tofu", "100 g", 100, 144, 15.6, 2.8, 8.7],
  ["White rice, cooked", "1 cup (158 g)", 158, 205, 4.3, 44.5, 0.4, "chawal"],
  ["Brown rice, cooked", "1 cup (195 g)", 195, 216, 5, 44.8, 1.8],
  ["Jeera rice", "1 cup (160 g)", 160, 250, 4.5, 45, 6],
  ["Chicken biryani", "1 plate (250 g)", 250, 450, 22, 55, 15],
  ["Veg biryani", "1 plate (250 g)", 250, 380, 9, 60, 11],
  ["Roti / chapati", "1 medium (40 g)", 40, 120, 3.1, 18, 3.7, "phulka"],
  ["Paratha, plain", "1 piece (80 g)", 80, 260, 5, 36, 10],
  ["Aloo paratha", "1 piece (120 g)", 120, 300, 6, 42, 12],
  ["Naan", "1 piece (90 g)", 90, 262, 8.7, 45, 5],
  ["Dal (tadka)", "1 bowl (200 g)", 200, 230, 12, 30, 7, "daal lentils"],
  ["Rajma", "1 bowl (200 g)", 200, 250, 12, 34, 7, "kidney beans"],
  ["Chole", "1 bowl (200 g)", 200, 300, 13, 38, 11, "chana chickpeas"],
  ["Sambar", "1 bowl (200 g)", 200, 150, 7, 22, 4],
  ["Idli", "2 pieces (80 g)", 80, 116, 4, 24, 0.4],
  ["Dosa, plain", "1 medium (100 g)", 100, 170, 4, 28, 4.5],
  ["Masala dosa", "1 piece (180 g)", 180, 330, 7, 46, 13],
  ["Upma", "1 bowl (200 g)", 200, 250, 6, 38, 8],
  ["Poha", "1 bowl (180 g)", 180, 270, 5, 45, 8],
  ["Samosa", "1 piece (60 g)", 60, 260, 4, 24, 17],
  ["Curd / plain yogurt", "1 cup (245 g)", 245, 150, 8.5, 11.4, 8, "dahi"],
  ["Greek yogurt, plain", "1 pot (170 g)", 170, 100, 17, 6, 0.7],
  ["Milk, whole", "1 glass (250 ml)", 250, 150, 8, 12, 8],
  ["Milk, toned", "1 glass (250 ml)", 250, 120, 8, 12, 4.5],
  ["Chai with milk and sugar", "1 cup (150 ml)", 150, 90, 2.5, 13, 3, "tea"],
  ["Coffee with milk", "1 cup (200 ml)", 200, 60, 3, 6, 2.5],
  ["Oats, cooked with milk", "1 bowl (250 g)", 250, 260, 11, 38, 7, "oatmeal porridge"],
  ["Bread, white", "1 slice (28 g)", 28, 75, 2.6, 14, 1],
  ["Bread, whole wheat", "1 slice (32 g)", 32, 80, 4, 14, 1.1, "brown bread"],
  ["Peanut butter", "1 tbsp (16 g)", 16, 94, 3.6, 3.5, 8],
  ["Almonds", "10 pieces (14 g)", 14, 81, 3, 3, 7, "badam"],
  ["Peanuts, roasted", "1 handful (28 g)", 28, 166, 7, 6, 14],
  ["Avocado", "half (100 g)", 100, 160, 2, 8.5, 14.7],
  ["Salad, mixed greens", "1 bowl (100 g)", 100, 20, 1.5, 3.5, 0.2],
  ["Pizza, cheese", "1 slice (107 g)", 107, 285, 12, 36, 10],
  ["Burger, chicken", "1 burger (200 g)", 200, 480, 25, 42, 23],
  ["French fries", "medium (117 g)", 117, 365, 4, 48, 17],
  ["Pasta, cooked", "1 cup (140 g)", 140, 220, 8, 43, 1.3],
  ["Maggi noodles", "1 pack cooked (70 g dry)", 70, 310, 7, 44, 12, "instant noodles"],
  ["Whey protein shake", "1 scoop in water (30 g)", 30, 120, 24, 3, 1.5],
  ["Gulab jamun", "1 piece (40 g)", 40, 150, 2, 22, 6],
  ["Dark chocolate", "1 square (10 g)", 10, 55, 0.8, 4.5, 4],
  ["Potato, boiled", "1 medium (150 g)", 150, 130, 3, 30, 0.2, "aloo"],
  ["Sweet potato, baked", "1 medium (114 g)", 114, 103, 2.3, 24, 0.2],
  ["Orange juice", "1 glass (250 ml)", 250, 112, 1.7, 26, 0.5],
  ["Cola", "1 can (330 ml)", 330, 139, 0, 35, 0, "soft drink coke"],
];

export const BUILTIN: (Food & { search: string })[] = RAW.map(([name, serving, grams, kcal, protein, carbs, fat, aliases], i) => ({
  id: `b${i}`,
  name,
  serving,
  grams,
  kcal,
  protein,
  carbs,
  fat,
  source: "builtin",
  search: `${name} ${aliases ?? ""}`.toLowerCase(),
}));

export function searchBuiltin(q: string, limit = 8): Food[] {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  return BUILTIN.filter((f) => words.every((w) => f.search.includes(w)))
    .slice(0, limit)
    .map(({ search: _s, ...f }) => { void _s; return f; });
}
