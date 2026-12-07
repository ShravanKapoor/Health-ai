import type { Metadata } from "next";
import { getCurrentGoal, requireUser } from "@/lib/dal";
import { getToday } from "@/lib/today";
import { planSchema, weekStart, type PlanPrefs } from "@/lib/ai/plan";
import { FALLBACK_GOAL } from "@/lib/nutrition";
import { MealPlan } from "@/components/dashboard/meal-plan";

export const metadata: Metadata = { title: "Meal plan" };

export default async function PlanPage() {
  const { supabase, user } = await requireUser();
  const { today } = await getToday();
  const week = weekStart(today);
  const [goal, { data, error }] = await Promise.all([
    getCurrentGoal(),
    supabase.from("meal_plans").select("week_start, prefs, plan, created_at").eq("user_id", user.id).order("week_start", { ascending: false }).limit(1).maybeSingle(),
  ]);
  const parsed = data ? planSchema.safeParse(data.plan) : null;
  return (
    <MealPlan
      today={today}
      week={week}
      planWeek={data?.week_start ?? null}
      plan={parsed?.success ? parsed.data : null}
      prefs={(data?.prefs as PlanPrefs) ?? null}
      goal={goal ?? FALLBACK_GOAL}
      setupNeeded={!!error && (error.code === "PGRST205" || error.code === "42P01")}
    />
  );
}
