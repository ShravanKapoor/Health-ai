import "server-only";
import { getCurrentGoal, getProfile } from "@/lib/dal";
import { getDay, getRange } from "@/lib/logs";
import { addDays } from "@/lib/day";
import { summarize, type DayStat } from "@/lib/insights";
import { FALLBACK_GOAL } from "@/lib/nutrition";

/** A short, factual summary of the person's data for the AI. No email or other identifiers. */
export async function coachContext(today: string) {
  const [{ profile }, g, day, range] = await Promise.all([getProfile(), getCurrentGoal(), getDay(today), getRange(addDays(today, -6), today)]);
  const goal = g ?? FALLBACK_GOAL;
  const days: DayStat[] = Array.from({ length: 7 }, (_, i) => {
    const d = addDays(today, i - 6);
    const t = range.days.get(d);
    return { day: d, kcal: t?.kcal ?? 0, protein: t?.protein ?? 0, carbs: t?.carbs ?? 0, fat: t?.fat ?? 0, entries: t?.entries ?? 0, water: range.water.get(d) ?? 0 };
  });
  const s = summarize(days);
  const age = profile?.birth_year ? new Date().getFullYear() - profile.birth_year : null;
  const w = range.weights.at(-1)?.weight_kg ?? Number(goal.start_weight_kg);
  return {
    goal,
    text: [
      `Goal: ${goal.goal} weight. Daily targets: ${goal.kcal_target} kcal, protein ${goal.protein_g} g, carbs ${goal.carbs_g} g, fat ${goal.fat_g} g, water ${goal.water_ml} ml.`,
      `Profile: ${profile?.sex ?? "unknown"} sex, ${age ?? "unknown"} years, ${profile?.height_cm ?? "?"} cm, latest weight ${w} kg (start ${goal.start_weight_kg} kg), activity ${profile?.activity_level ?? "unknown"}.`,
      `Today (${today}): ${day.totals.kcal} kcal, P ${day.totals.protein} g, C ${day.totals.carbs} g, F ${day.totals.fat} g, water ${day.waterMl} ml. Foods: ${day.foods.map((f) => `${f.name} (${f.meal}, ${f.kcal} kcal)`).join("; ") || "none yet"}.`,
      `Last 7 days: ${s.loggedDays} days logged, average ${Math.round(s.kcal)} kcal, protein ${Math.round(s.protein)} g, water ${Math.round(s.water)} ml on tracked days.`,
    ].join("\n"),
  };
}
