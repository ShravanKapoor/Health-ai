import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Every table that holds a person's data, and the column that links it to them.
 * Add new tables here so they are included in "Download my data".
 * (Account deletion needs no list: every table cascades from auth.users.)
 */
export const USER_TABLES: { table: string; owner: string; order?: string }[] = [
  { table: "profiles", owner: "id", order: "id" },
  { table: "goals", owner: "user_id", order: "starts_on" },
  { table: "food_logs", owner: "user_id", order: "eaten_on" },
  { table: "water_logs", owner: "user_id", order: "logged_on" },
  { table: "weight_logs", owner: "user_id", order: "logged_on" },
  { table: "mood_logs", owner: "user_id", order: "logged_on" },
  { table: "push_subscriptions", owner: "user_id", order: "created_at" },
  { table: "meal_plans", owner: "user_id" },
  { table: "ai_usage", owner: "user_id" },
];

const MISSING = new Set(["42P01", "PGRST205"]);

/** Everything stored about this user, table by table. Tables not set up yet are skipped. */
export async function collectUserData(supabase: SupabaseClient, userId: string) {
  const out: Record<string, unknown[]> = {};
  for (const t of USER_TABLES) {
    const rows: unknown[] = [];
    for (let from = 0; ; from += 1000) {
      let q = supabase.from(t.table).select("*").eq(t.owner, userId);
      if (t.order) q = q.order(t.order);
      const { data, error } = await q.range(from, from + 999);
      if (error) {
        if (MISSING.has(error.code ?? "")) break;
        throw new Error(`export ${t.table}: ${error.code} ${error.message}`);
      }
      rows.push(...(data ?? []));
      if (!data || data.length < 1000) break;
    }
    out[t.table] = rows;
  }
  return out;
}
