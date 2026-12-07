export type FoodSource = "builtin" | "ifct" | "usda" | "fatsecret" | "off" | "custom";

/** How much we trust each source, for ranking: curated and lab-analysed first, crowd-sourced last. */
export const SOURCE_TRUST: Record<FoodSource, number> = { builtin: 1, ifct: 0.95, usda: 0.85, fatsecret: 0.8, off: 0.6, custom: 0.7 };

/** One food as the search returns it: nutrients for ONE serving. */
export type Food = {
  id: string;
  name: string;
  brand?: string;
  serving: string; // e.g. "1 medium (118 g)" or "100 g"
  grams?: number; // grams in one serving, when known
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  source: FoodSource;
};

export const MEALS = ["breakfast", "lunch", "dinner", "snacks"] as const;
export type Meal = (typeof MEALS)[number];
export const MEAL_LABEL: Record<Meal, string> = { breakfast: "Breakfast", lunch: "Lunch", dinner: "Dinner", snacks: "Snacks" };

export const round1 = (n: number) => Math.round(n * 10) / 10;

/** Nutrients for a given number of servings. */
export function scale(food: Pick<Food, "kcal" | "protein" | "carbs" | "fat">, quantity: number) {
  return {
    kcal: Math.round(food.kcal * quantity),
    protein: round1(food.protein * quantity),
    carbs: round1(food.carbs * quantity),
    fat: round1(food.fat * quantity),
  };
}

/** Suggest a meal from the local hour. */
export function mealForHour(h: number): Meal {
  if (h < 11) return "breakfast";
  if (h < 16) return "lunch";
  if (h < 21) return "dinner";
  return "snacks";
}
