import { z } from "zod";

export const DIETS = { veg: "Vegetarian", egg: "Eggetarian", nonveg: "Non-vegetarian", vegan: "Vegan", jain: "Jain" } as const;
export const REGIONS = { any: "Mixed Indian", north: "North Indian", south: "South Indian", west: "Gujarati / Maharashtrian", east: "Bengali / Eastern" } as const;

export const planPrefs = z.object({
  diet: z.enum(Object.keys(DIETS) as [keyof typeof DIETS, ...(keyof typeof DIETS)[]]),
  region: z.enum(Object.keys(REGIONS) as [keyof typeof REGIONS, ...(keyof typeof REGIONS)[]]),
  notes: z.string().trim().max(200).default(""),
});
export type PlanPrefs = z.infer<typeof planPrefs>;

const planItem = z.object({ name: z.string().min(1).max(120), portion: z.string().max(60), kcal: z.number().min(0).max(3000), protein: z.number().min(0).max(300), carbs: z.number().min(0).max(500), fat: z.number().min(0).max(300) });
const planMeal = z.object({ meal: z.enum(["breakfast", "lunch", "dinner", "snacks"]), items: z.array(planItem).min(1).max(6) });
export const planSchema = z.object({ days: z.array(z.object({ day: z.string().max(12), meals: z.array(planMeal).min(3).max(4) })).length(7), tips: z.array(z.string().max(200)).max(5).default([]) });
export type Plan = z.infer<typeof planSchema>;
export type PlanItem = z.infer<typeof planItem>;

/** Monday of the week that contains `day` (YYYY-MM-DD). */
export function weekStart(day: string) {
  const d = new Date(day + "T12:00:00Z");
  const dow = (d.getUTCDay() + 6) % 7;
  d.setUTCDate(d.getUTCDate() - dow);
  return d.toISOString().slice(0, 10);
}
