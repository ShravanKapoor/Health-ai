import { notFound } from "next/navigation";
import { AppNav } from "@/components/dashboard/app-nav";
import { Diary } from "@/components/dashboard/diary";
import { CalorieBars, WeightLine } from "@/components/dashboard/charts";
import { InsightList } from "@/components/dashboard/insight-list";
import { StatTiles } from "@/components/dashboard/stat-tiles";
import { insights } from "@/lib/insights";
import { addDays } from "@/lib/day";
import type { FoodLog } from "@/lib/logs";

const row = (id: number, meal: FoodLog["meal"], name: string, kcal: number, serving = "1 serving", quantity = 1): FoodLog => ({ id, meal, name, brand: null, serving, quantity, kcal, protein_g: 20, carbs_g: 40, fat_g: 10, source: "builtin", created_at: "" });

/** Dev-only preview of the diary, charts and insights with sample data. */
export default function PreviewTracking() {
  if (process.env.NODE_ENV !== "development") notFound();
  const today = "2026-12-07";
  const goal = { goal: "lose" as const, kcal_target: 2260, protein_g: 160, carbs_g: 263, fat_g: 63, water_ml: 2800, start_weight_kg: 80 };
  const kc = [2100, 2400, 1900, 0, 2250, 2600, 2000, 1800, 2300, 2150, 0, 2500, 2200, 1180];
  const bars = kc.map((k, i) => ({ day: addDays(today, i - 13), kcal: k, entries: k ? 3 : 0 }));
  const pts = [0, 6, 13, 20, 27, 34, 41, 48, 55, 62, 69, 76, 83, 89].map((d, i) => ({ day: addDays(today, d - 89), v: Math.round((80 - i * 0.35 + (i % 3) * 0.2) * 10) / 10 }));
  const days = bars.slice(-7).map((b) => ({ ...b, protein: 120, carbs: 230, fat: 70, water: 2100 }));
  return (
    <div className="app">
      <AppNav name="Shravan" />
      <main className="app-main" style={{ display: "grid", gap: 40 }}>
        <Diary day={today} today={today} label="Today" prev={addDays(today, -1)} next={null} ready goal={goal}
          foods={[row(1, "breakfast", "Oats", 380), row(2, "breakfast", "Banana, medium", 105, "1 medium (118 g)", 1), row(3, "lunch", "Dal tadka", 230, "1 bowl", 1.5), row(4, "lunch", "Roti", 465, "1 roti (40 g)", 4), row(5, "snacks", "Greek yogurt", 146, "100 g", 1.7)]}
          totals={{ kcal: 1326, protein: 100, carbs: 200, fat: 50 }} />
        <div className="page">
          <StatTiles tiles={[{ label: "Current weight", value: 75.6, decimals: 1, unit: "kg", note: "−4.4 kg since start" }, { label: "Avg calories, 7 days", value: 2161, unit: "kcal", note: "6 of 7 days logged" }, { label: "Avg water, 7 days", value: 2100, unit: "ml", note: "Target 2,800 ml" }]} />
          <section className="glass chart-card"><h2>Weight</h2><WeightLine points={pts} start={80} unit="kg" from={addDays(today, -89)} to={today} /></section>
          <section className="glass chart-card"><h2>Calories, last 14 days</h2><CalorieBars days={bars} target={2260} /></section>
          <InsightList items={insights(days, { kcal: 2260, protein: 160, carbs: 263, fat: 63, water: 2800, goal: "lose" }, -0.6, "kg")} />
        </div>
      </main>
    </div>
  );
}
