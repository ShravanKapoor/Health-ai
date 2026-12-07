"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/dal";
import { DAY_RE, daysBetween, todayIn } from "@/lib/day";
import { MEALS } from "@/lib/foods/types";
import { lbToKg } from "@/lib/nutrition";
import { allow, RULES } from "@/lib/rate-limit";

export type ActionResult = { ok: true } | { ok: false; error: string };

const SETUP = "Your food, water and weight tables aren't set up yet. Run supabase/migrations/0002_logs.sql in the Supabase SQL Editor, then try again.";

function fail(what: string, err: { code?: string; message?: string }): ActionResult {
  console.error(`[logs] ${what} failed`, err.code, err.message);
  const code = err.code ?? "";
  const msg = (err.message ?? "").toLowerCase();
  if (code === "42P01" || code === "PGRST205" || code === "42501" || msg.includes("could not find the table") || msg.includes("does not exist") || msg.includes("row-level security") || msg.includes("permission denied")) return { ok: false, error: SETUP };
  if (code === "23514") return { ok: false, error: "That number is outside the allowed range." };
  return { ok: false, error: `Couldn't save that (${code || "error"}). Try again.` };
}

/** A day within a year of today (UTC give or take a day for time zones). */
const day = z.string().regex(DAY_RE).refine((d) => Math.abs(daysBetween(todayIn("UTC"), d)) <= 366, "Pick a date within a year of today.");
const SLOW: ActionResult = { ok: false, error: "You're saving very fast. Wait a moment and try again." };
/** The signed-in user, unless they've passed the write limit (which stops scripted floods). */
async function writer() {
  const ctx = await requireUser();
  return (await allow(ctx.supabase, RULES.writes, { userId: ctx.user.id })) ? ctx : null;
}
/** The database knows four sources; IFCT counts as built-in reference data and FatSecret as custom (external_id keeps the origin). */
const dbSource = (s: string) => (s === "ifct" ? "builtin" : s === "fatsecret" ? "custom" : s);
const done = (): ActionResult => { revalidatePath("/dashboard", "layout"); return { ok: true }; };

const foodSchema = z.object({
  day,
  meal: z.enum(MEALS),
  name: z.string().trim().min(1, "Give the food a name.").max(120),
  brand: z.string().trim().max(80).optional(),
  serving: z.string().trim().max(60).optional(),
  quantity: z.number().gt(0, "Amount must be more than 0.").max(100),
  kcal: z.number().min(0).max(10000),
  protein: z.number().min(0).max(1000),
  carbs: z.number().min(0).max(1000),
  fat: z.number().min(0).max(1000),
  source: z.enum(["builtin", "ifct", "usda", "fatsecret", "off", "custom"]),
  externalId: z.string().max(60).optional(),
});
export type FoodInput = z.input<typeof foodSchema>;

/** kcal and macros are for ONE serving; the row stores the totals for `quantity` servings. */
export async function addFood(input: FoodInput): Promise<ActionResult> {
  const p = foodSchema.safeParse(input);
  if (!p.success) return { ok: false, error: p.error.issues[0].message };
  const v = p.data;
  const kcal = Math.round(v.kcal * v.quantity);
  if (kcal > 10000) return { ok: false, error: "That's more than 10,000 kcal in one entry. Check the amount." };
  const r1 = (x: number) => Math.min(9999, Math.round(x * v.quantity * 10) / 10);
  const w = await writer();
  if (!w) return SLOW;
  const { supabase, user } = w;
  const { error } = await supabase.from("food_logs").insert({
    user_id: user.id, eaten_on: v.day, meal: v.meal, name: v.name, brand: v.brand || null, serving: v.serving || null,
    quantity: Math.round(v.quantity * 100) / 100, kcal, protein_g: r1(v.protein), carbs_g: r1(v.carbs), fat_g: r1(v.fat),
    source: dbSource(v.source), external_id: v.externalId || null,
  });
  return error ? fail("add food", error) : done();
}

export async function deleteFood(id: number): Promise<ActionResult> {
  if (!Number.isSafeInteger(id) || id <= 0) return { ok: false, error: "Unknown entry." };
  const w = await writer();
  if (!w) return SLOW;
  const { supabase, user } = w;
  const { error } = await supabase.from("food_logs").delete().eq("id", id).eq("user_id", user.id);
  return error ? fail("delete food", error) : done();
}

export async function addWater(d: string, ml: number): Promise<ActionResult> {
  const p = z.object({ d: day, ml: z.number().int().min(1).max(3000) }).safeParse({ d, ml });
  if (!p.success) return { ok: false, error: p.error.issues[0].message };
  const w = await writer();
  if (!w) return SLOW;
  const { supabase, user } = w;
  const { error } = await supabase.from("water_logs").insert({ user_id: user.id, logged_on: d, ml });
  return error ? fail("add water", error) : done();
}

/** Undo: removes the most recent water entry of that day. */
export async function undoWater(d: string): Promise<ActionResult> {
  if (!day.safeParse(d).success) return { ok: false, error: "Bad date." };
  const w = await writer();
  if (!w) return SLOW;
  const { supabase, user } = w;
  const { data, error } = await supabase.from("water_logs").select("id").eq("user_id", user.id).eq("logged_on", d).order("created_at", { ascending: false }).limit(1).maybeSingle();
  if (error) return fail("undo water", error);
  if (!data) return { ok: true };
  const { error: delErr } = await supabase.from("water_logs").delete().eq("id", data.id).eq("user_id", user.id);
  return delErr ? fail("undo water", delErr) : done();
}

export async function logWeight(d: string, value: number, units: "metric" | "imperial"): Promise<ActionResult> {
  const kg = units === "imperial" ? lbToKg(value) : value;
  const p = z.object({ d: day, kg: z.number().min(30, "Weight looks too low.").max(300, "Weight looks too high.") }).safeParse({ d, kg });
  if (!p.success) return { ok: false, error: p.error.issues[0].message };
  const w = await writer();
  if (!w) return SLOW;
  const { supabase, user } = w;
  const { error } = await supabase.from("weight_logs").upsert({ user_id: user.id, logged_on: d, weight_kg: Math.round(kg * 10) / 10 }, { onConflict: "user_id,logged_on" });
  return error ? fail("log weight", error) : done();
}

export async function saveMood(d: string, mood: number, energy: number, note: string): Promise<ActionResult> {
  const p = z.object({ d: day, mood: z.number().int().min(1).max(5), energy: z.number().int().min(1).max(5), note: z.string().trim().max(200) }).safeParse({ d, mood, energy, note });
  if (!p.success) return { ok: false, error: p.error.issues[0].message };
  const w = await writer();
  if (!w) return SLOW;
  const { supabase, user } = w;
  const { error } = await supabase.from("mood_logs").upsert({ user_id: user.id, logged_on: d, mood, energy, note: p.data.note || null }, { onConflict: "user_id,logged_on" });
  if (error && (error.code === "42P01" || error.code === "PGRST205")) return { ok: false, error: "Mood check-ins aren't set up yet. Run supabase/migrations/0004_mood.sql in the Supabase SQL Editor." };
  return error ? fail("save mood", error) : done();
}

/** Adds several foods at once (voice and photo logging). Each item uses the same rules as addFood. */
export async function addFoods(items: FoodInput[]): Promise<ActionResult> {
  if (!Array.isArray(items) || items.length === 0 || items.length > 15) return { ok: false, error: "Add between 1 and 15 foods at a time." };
  const rows = [];
  const w = await writer();
  if (!w) return SLOW;
  const { supabase, user } = w;
  for (const it of items) {
    const p = foodSchema.safeParse(it);
    if (!p.success) return { ok: false, error: `${String(it?.name ?? "A food")}: ${p.error.issues[0].message}` };
    const v = p.data;
    const kcal = Math.round(v.kcal * v.quantity);
    if (kcal > 10000) return { ok: false, error: `${v.name}: that's more than 10,000 kcal.` };
    const r1 = (x: number) => Math.min(9999, Math.round(x * v.quantity * 10) / 10);
    rows.push({ user_id: user.id, eaten_on: v.day, meal: v.meal, name: v.name, brand: v.brand || null, serving: v.serving || null, quantity: Math.round(v.quantity * 100) / 100, kcal, protein_g: r1(v.protein), carbs_g: r1(v.carbs), fat_g: r1(v.fat), source: dbSource(v.source), external_id: v.externalId || null });
  }
  const { error } = await supabase.from("food_logs").insert(rows);
  return error ? fail("add foods", error) : done();
}

export async function setWeeklyEmail(on: boolean): Promise<ActionResult> {
  const w = await writer();
  if (!w) return SLOW;
  const { supabase, user } = w;
  const { error } = await supabase.from("profiles").update({ weekly_email: !!on }).eq("id", user.id);
  if (error && (error.code === "42703" || error.code === "PGRST204")) return { ok: false, error: "Weekly reports need supabase/migrations/0007_email.sql. Run it in the Supabase SQL Editor." };
  return error ? fail("weekly email", error) : done();
}
