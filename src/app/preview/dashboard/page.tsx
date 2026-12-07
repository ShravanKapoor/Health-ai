import { notFound } from "next/navigation";
import { AppNav } from "@/components/dashboard/app-nav";
import { Today } from "@/components/dashboard/today";
import type { FoodLog } from "@/lib/logs";
import { gamify } from "@/lib/gamify";
import { Coach } from "@/components/dashboard/coach";

const PROGRESS = gamify({ today: "2026-12-07", foodDays: new Map(["2026-12-03", "2026-12-04", "2026-12-05", "2026-12-06", "2026-12-07"].map((d) => [d, { kcal: 2200, protein: 150, entries: 4 }])), waterDays: new Map([["2026-12-06", 2900]]), weighDays: ["2026-12-06"], moodDays: [], targets: { kcal: 2260, protein: 160, water: 2800 } });

const row = (id: number, meal: FoodLog["meal"], name: string, kcal: number): FoodLog => ({ id, meal, name, brand: null, serving: "1 serving", quantity: 1, kcal, protein_g: 20, carbs_g: 40, fat_g: 10, source: "builtin", created_at: "" });
const SAMPLE = [row(1, "breakfast", "Oats", 380), row(2, "breakfast", "Banana", 105), row(3, "lunch", "Dal", 230), row(4, "lunch", "Roti", 465)];

/** Dev-only preview of the dashboard with sample targets. Hidden in production. */
export default function PreviewDashboard() {
  if (process.env.NODE_ENV !== "development") notFound();
  return (
    <div className="app">
      <AppNav name="Shravan" />
      <main className="app-main">
        <Today
          name="Shravan" units="metric" today={new Date().toISOString().slice(0, 10)} ready
          goal={{ goal: "lose", kcal_target: 2260, protein_g: 160, carbs_g: 263, fat_g: 63, water_ml: 2800, start_weight_kg: 80 }}
          foods={SAMPLE} totals={{ kcal: 1180, protein: 68, carbs: 150, fat: 38 }} waterMl={1250}
          weight={{ logged_on: "2026-12-06", weight_kg: 79.4 }} prevWeight={null} mood={null} progress={PROGRESS} heightCm={178} activity={{ available: true, ready: true, connected: true, lastSync: new Date().toISOString(), days: [{ day: new Date().toISOString().slice(0, 10), steps: 6420, active_kcal: 310 }] }}
        />
      </main>
      <Coach />
    </div>
  );
}
