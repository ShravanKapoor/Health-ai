"use server";
import { redirect } from "next/navigation";
import { onboardingSchema, targets } from "@/lib/nutrition";
import { requireUser } from "@/lib/dal";

export type OnboardingState = { error?: string };

export async function saveOnboarding(_: OnboardingState, form: FormData): Promise<OnboardingState> {
  const parsed = onboardingSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const v = parsed.data;
  const t = targets(v);
  const { supabase, user } = await requireUser();

  const { error: pErr } = await supabase
    .from("profiles")
    .update({
      display_name: v.displayName,
      sex: v.sex,
      birth_year: new Date().getFullYear() - v.age,
      height_cm: Math.round(v.heightCm * 10) / 10,
      activity_level: v.activity,
      units: v.units,
      onboarded_at: new Date().toISOString(),
    })
    .eq("id", user.id);
  if (pErr) return { error: "We couldn't save your profile. Please try again." };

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
  if (gErr) return { error: "We couldn't save your targets. Please try again." };

  redirect("/dashboard");
}
