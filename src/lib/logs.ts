import "server-only";
import { cache } from "react";
import { requireUser } from "./dal";
import type { Meal } from "./foods/types";

export type FoodLog = {
  id: number; meal: Meal; name: string; brand: string | null; serving: string | null;
  quantity: number; kcal: number; protein_g: number; carbs_g: number; fat_g: number; source: string; created_at: string;
};
export type WaterLog = { id: number; ml: number; created_at: string };
export type WeightLog = { logged_on: string; weight_kg: number };
export type Totals = { kcal: number; protein: number; carbs: number; fat: number };

const n = (v: unknown) => Number(v) || 0;

export function totalsOf(rows: Pick<FoodLog, "kcal" | "protein_g" | "carbs_g" | "fat_g">[]): Totals {
  const t = { kcal: 0, protein: 0, carbs: 0, fat: 0 };
  for (const r of rows) { t.kcal += n(r.kcal); t.protein += n(r.protein_g); t.carbs += n(r.carbs_g); t.fat += n(r.fat_g); }
  return { kcal: Math.round(t.kcal), protein: Math.round(t.protein), carbs: Math.round(t.carbs), fat: Math.round(t.fat) };
}

/** Everything logged on one day. `ready` is false when the tables are missing (SQL not run yet). */
export const getDay = cache(async (day: string) => {
  const { supabase, user } = await requireUser();
  const [foods, water, weight] = await Promise.all([
    supabase.from("food_logs").select("id, meal, name, brand, serving, quantity, kcal, protein_g, carbs_g, fat_g, source, created_at").eq("user_id", user.id).eq("eaten_on", day).order("created_at"),
    supabase.from("water_logs").select("id, ml, created_at").eq("user_id", user.id).eq("logged_on", day).order("created_at"),
    supabase.from("weight_logs").select("logged_on, weight_kg").eq("user_id", user.id).lte("logged_on", day).order("logged_on", { ascending: false }).limit(2),
  ]);
  const ready = !foods.error && !water.error && !weight.error;
  const foodRows = ((foods.data ?? []) as FoodLog[]).map((r) => ({ ...r, quantity: n(r.quantity), protein_g: n(r.protein_g), carbs_g: n(r.carbs_g), fat_g: n(r.fat_g) }));
  const waterRows = (water.data ?? []) as WaterLog[];
  const weights = ((weight.data ?? []) as WeightLog[]).map((w) => ({ ...w, weight_kg: n(w.weight_kg) }));
  return {
    ready,
    foods: foodRows,
    totals: totalsOf(foodRows),
    water: waterRows,
    waterMl: waterRows.reduce((s, w) => s + w.ml, 0),
    weight: weights[0] ?? null,
    prevWeight: weights[1] ?? null,
  };
});

export type DayTotal = Totals & { day: string; entries: number };

/** Daily food totals, water and weights between two days (inclusive). */
export const getRange = cache(async (from: string, to: string) => {
  const { supabase, user } = await requireUser();
  const [foods, water, weights] = await Promise.all([
    supabase.from("food_logs").select("eaten_on, kcal, protein_g, carbs_g, fat_g").eq("user_id", user.id).gte("eaten_on", from).lte("eaten_on", to).limit(5000),
    supabase.from("water_logs").select("logged_on, ml").eq("user_id", user.id).gte("logged_on", from).lte("logged_on", to).limit(5000),
    supabase.from("weight_logs").select("logged_on, weight_kg").eq("user_id", user.id).gte("logged_on", from).lte("logged_on", to).order("logged_on"),
  ]);
  const byDay = new Map<string, DayTotal>();
  for (const r of (foods.data ?? []) as { eaten_on: string; kcal: number; protein_g: number; carbs_g: number; fat_g: number }[]) {
    const d = byDay.get(r.eaten_on) ?? { day: r.eaten_on, kcal: 0, protein: 0, carbs: 0, fat: 0, entries: 0 };
    d.kcal += n(r.kcal); d.protein += n(r.protein_g); d.carbs += n(r.carbs_g); d.fat += n(r.fat_g); d.entries += 1;
    byDay.set(r.eaten_on, d);
  }
  const waterByDay = new Map<string, number>();
  for (const r of (water.data ?? []) as { logged_on: string; ml: number }[]) waterByDay.set(r.logged_on, (waterByDay.get(r.logged_on) ?? 0) + r.ml);
  return {
    ready: !foods.error && !water.error && !weights.error,
    days: byDay,
    water: waterByDay,
    weights: ((weights.data ?? []) as WeightLog[]).map((w) => ({ ...w, weight_kg: n(w.weight_kg) })),
  };
});

export type MoodLog = { logged_on: string; mood: number; energy: number; note: string | null };

export const getMood = cache(async (day: string) => {
  const { supabase, user } = await requireUser();
  const { data, error } = await supabase.from("mood_logs").select("logged_on, mood, energy, note").eq("user_id", user.id).eq("logged_on", day).maybeSingle();
  return { ready: !error, mood: (data as MoodLog | null) ?? null };
});

export const getMoods = cache(async (from: string, to: string) => {
  const { supabase, user } = await requireUser();
  const { data } = await supabase.from("mood_logs").select("logged_on, mood, energy, note").eq("user_id", user.id).gte("logged_on", from).lte("logged_on", to).order("logged_on");
  return (data ?? []) as MoodLog[];
});

export const getActivity = cache(async (day: string) => {
  const { supabase, user } = await requireUser();
  const [conn, act] = await Promise.all([
    supabase.from("wearable_connections").select("provider, connected_at, last_sync_at").eq("user_id", user.id).eq("provider", "google_health").maybeSingle(),
    supabase.from("activity_logs").select("day, steps, active_kcal").eq("user_id", user.id).lte("day", day).order("day", { ascending: false }).limit(7),
  ]);
  return {
    ready: !conn.error,
    connected: !!conn.data,
    lastSync: (conn.data?.last_sync_at as string | null) ?? null,
    days: (act.data ?? []) as { day: string; steps: number | null; active_kcal: number | null }[],
  };
});
