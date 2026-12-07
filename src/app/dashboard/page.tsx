import type { Metadata } from "next";
import { getCurrentGoal, getProfile } from "@/lib/dal";
import { Today } from "@/components/dashboard/today";

export const metadata: Metadata = { title: "Today" };

export default async function DashboardPage() {
  const [{ profile }, goal] = await Promise.all([getProfile(), getCurrentGoal()]);
  const first = (profile?.display_name ?? "").split(" ")[0];
  return (
    <Today
      name={first}
      goal={goal ?? { goal: "maintain", kcal_target: 2000, protein_g: 120, carbs_g: 230, fat_g: 65, water_ml: 2000, start_weight_kg: 70 }}
      units={profile?.units ?? "metric"}
    />
  );
}
