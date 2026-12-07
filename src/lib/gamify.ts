/** Streaks, XP, levels and badges, all derived from the logs. Pure, so no extra tables. */
import { addDays } from "./day";

export type Activity = {
  today: string;
  foodDays: Map<string, { kcal: number; protein: number; entries: number }>;
  waterDays: Map<string, number>;
  weighDays: string[];
  moodDays: string[];
  targets: { kcal: number; protein: number; water: number };
};

export type Badge = { id: string; name: string; desc: string; icon: string; earned: boolean; progress: number; goal: number };

/** Days in a row with food logged, ending today (or yesterday if today is still empty). */
export function currentStreak(days: Set<string>, today: string) {
  let d = days.has(today) ? today : addDays(today, -1);
  let n = 0;
  while (days.has(d)) { n++; d = addDays(d, -1); }
  return n;
}

export function bestStreak(days: Set<string>) {
  const sorted = [...days].sort();
  let best = 0, run = 0, prev = "";
  for (const d of sorted) {
    run = prev && addDays(prev, 1) === d ? run + 1 : 1;
    best = Math.max(best, run);
    prev = d;
  }
  return best;
}

export const levelFor = (xp: number) => {
  const level = Math.floor(Math.sqrt(xp / 50)) + 1;
  const floor = 50 * (level - 1) ** 2;
  const next = 50 * level ** 2;
  return { level, floor, next, pct: (xp - floor) / (next - floor) };
};

export function gamify(a: Activity) {
  const food = new Set([...a.foodDays].filter(([, v]) => v.entries > 0).map(([d]) => d));
  const entries = [...a.foodDays.values()].reduce((s, v) => s + v.entries, 0);
  const waterHit = [...a.waterDays.values()].filter((ml) => ml >= a.targets.water).length;
  const proteinHit = [...a.foodDays.values()].filter((v) => v.entries && v.protein >= a.targets.protein * 0.95).length;
  const bullseye = [...a.foodDays.values()].filter((v) => v.entries && Math.abs(v.kcal - a.targets.kcal) <= a.targets.kcal * 0.05).length;
  const streak = currentStreak(food, a.today);
  const best = bestStreak(food);

  const xp = food.size * 20 + Math.min(entries, 2000) * 2 + waterHit * 15 + a.weighDays.length * 10 + a.moodDays.length * 5 + bullseye * 10;
  const b = (id: string, name: string, desc: string, icon: string, progress: number, goal: number): Badge => ({ id, name, desc, icon, earned: progress >= goal, progress: Math.min(progress, goal), goal });
  const badges = [
    b("first", "First bite", "Log your first food", "🍽️", entries, 1),
    b("s3", "On a roll", "Log food 3 days in a row", "🔥", best, 3),
    b("s7", "Week warrior", "Log food 7 days in a row", "⚡", best, 7),
    b("s30", "Unstoppable", "Log food 30 days in a row", "🏆", best, 30),
    b("water1", "Hydrated", "Hit your water target", "💧", waterHit, 1),
    b("water7", "Hydration hero", "Hit your water target on 7 days", "🌊", waterHit, 7),
    b("scale", "On the scale", "Log your weight", "⚖️", a.weighDays.length, 1),
    b("scale10", "Steady tracker", "Log your weight 10 times", "📈", a.weighDays.length, 10),
    b("protein", "Protein pro", "Hit your protein target on 5 days", "💪", proteinHit, 5),
    b("bull", "Bullseye", "Land within 5% of your calorie target on 7 days", "🎯", bullseye, 7),
    b("mood", "Mindful", "Check in your mood 7 times", "🧘", a.moodDays.length, 7),
    b("century", "Century", "Log 100 foods", "💯", entries, 100),
  ];
  return { xp, ...levelFor(xp), streak, best, badges, earned: badges.filter((x) => x.earned).length };
}
