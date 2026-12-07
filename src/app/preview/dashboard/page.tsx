import { notFound } from "next/navigation";
import { AppNav } from "@/components/dashboard/app-nav";
import { Today } from "@/components/dashboard/today";

/** Dev-only preview of the dashboard with sample targets. Hidden in production. */
export default function PreviewDashboard() {
  if (process.env.NODE_ENV !== "development") notFound();
  return (
    <div className="app">
      <AppNav name="Shravan" />
      <main className="app-main">
        <Today name="Shravan" units="metric" goal={{ goal: "lose", kcal_target: 2260, protein_g: 160, carbs_g: 263, fat_g: 63, water_ml: 2800, start_weight_kg: 80 }} />
      </main>
    </div>
  );
}
