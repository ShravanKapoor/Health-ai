import "server-only";
import { cache } from "react";
import { addDays } from "./day";
import { getMoods, getRange } from "./logs";
import { gamify } from "./gamify";
import type { Goal } from "./dal";

/** A year of activity, turned into streaks, XP and badges. */
export const getProgress = cache(async (today: string, goal: Goal) => {
  const from = addDays(today, -364);
  const [range, moods] = await Promise.all([getRange(from, today), getMoods(from, today)]);
  return gamify({
    today,
    foodDays: range.days,
    waterDays: range.water,
    weighDays: range.weights.map((w) => w.logged_on),
    moodDays: moods.map((m) => m.logged_on),
    targets: { kcal: goal.kcal_target, protein: goal.protein_g, water: goal.water_ml },
  });
});
