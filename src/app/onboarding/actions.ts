"use server";
import { redirect } from "next/navigation";
import { onboardingSchema, targets } from "@/lib/nutrition";
import { requireUser } from "@/lib/dal";

export type OnboardingState = { error?: string };

const SETUP = "The database isn't set up yet. Run supabase/migrations/0001_profiles_and_goals.sql in the Supabase SQL Editor, then press Start tracking again.";

/** Turns a Supabase error into a message that says what to fix. */
function explain(what: string, err: { code?: string; message?: string }) {
  console.error(`[onboarding] ${what} failed`, err.code, err.message);
  const code = err.code ?? "";
  const msg = (err.message ?? "").toLowerCase();
  if (code === "42P01" || code === "PGRST205" || msg.includes("could not find the table") || msg.includes("does not exist")) return SETUP;
  if (code === "42501" || msg.includes("row-level security") || msg.includes("permission denied")) return SETUP;
  if (code === "23514") return "One of your numbers is outside the allowed range. Go back and check your details.";
  return `We couldn't save your ${what} (${code || "error"}: ${err.message ?? "unknown"}).`;
}

export async function saveOnboarding(_: OnboardingState, form: FormData): Promise<OnboardingState> {
  const parsed = onboardingSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const v = parsed.data;
  const t = targets(v);
  const { supabase, user } = await requireUser();

  const { error: pErr } = await supabase
    .from("profiles")
    .upsert({
      id: user.id,
      display_name: v.displayName,
      sex: v.sex,
      birth_year: new Date().getFullYear() - v.age,
      height_cm: Math.round(v.heightCm * 10) / 10,
      activity_level: v.activity,
      units: v.units,
      onboarded_at: new Date().toISOString(),
    });
  if (pErr) return { error: explain("profile", pErr) };

  const { error: gErr } = await supabase.from("goals").insert({
    user_id: user.id,
    goal: v.goal,
    kcal_target: t.kcal,
    protein_g: t.protein,
    carbs_g: t.carbs,
    fat_g: t.fat,
    water_ml: t.waterMl,
    start_weight_kg: Math.round(v.weightKg * 10) / 10,
  });
  if (gErr) return { error: explain("targets", gErr) };

  redirect("/dashboard");
}
