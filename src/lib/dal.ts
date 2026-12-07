import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export type Profile = {
  id: string;
  display_name: string | null;
  sex: "male" | "female" | "other" | null;
  birth_year: number | null;
  height_cm: number | null;
  activity_level: string | null;
  units: "metric" | "imperial";
  onboarded_at: string | null;
};
export type Goal = { goal: "lose" | "maintain" | "gain"; kcal_target: number; protein_g: number; carbs_g: number; fat_g: number; water_ml: number; start_weight_kg: number };

/** The signed-in user, verified with Supabase. Sends visitors to /login. */
export const requireUser = cache(async () => {
  await connection(); // always per request, never prerendered
  if (!isSupabaseConfigured) redirect("/login?error=not-configured");
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) redirect("/login");
  return { supabase, user: data.user };
});

export const getProfile = cache(async () => {
  const { supabase, user } = await requireUser();
  const { data } = await supabase.from("profiles").select("id, display_name, sex, birth_year, height_cm, activity_level, units, onboarded_at").eq("id", user.id).maybeSingle();
  return { user, profile: data as Profile | null };
});

export const getCurrentGoal = cache(async () => {
  const { supabase, user } = await requireUser();
  const { data } = await supabase.from("goals").select("goal, kcal_target, protein_g, carbs_g, fat_g, water_ml, start_weight_kg").eq("user_id", user.id).order("starts_on", { ascending: false }).order("id", { ascending: false }).limit(1).maybeSingle();
  return data as Goal | null;
});
