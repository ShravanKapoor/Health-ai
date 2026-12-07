import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { addDays, todayIn } from "@/lib/day";
import { decrypt } from "./crypto";
import { accessToken, dailyRollup } from "./google";

/** Pulls the last 14 days of steps and active calories from Google Health into activity_logs. */
export async function syncGoogleHealth(userId: string, tz: string | null) {
  const admin = createAdminClient();
  if (!admin) throw new Error("SUPABASE_SECRET_KEY missing.");
  const { data: conn } = await admin.from("wearable_connections").select("refresh_token_enc").eq("user_id", userId).eq("provider", "google_health").maybeSingle();
  if (!conn) return { connected: false as const };
  let token: string;
  try {
    token = await accessToken(decrypt(conn.refresh_token_enc));
  } catch (e) {
    if ((e as { revoked?: boolean }).revoked) {
      await admin.from("wearable_connections").delete().eq("user_id", userId).eq("provider", "google_health");
      return { connected: false as const, revoked: true };
    }
    throw e;
  }
  const to = todayIn(tz ?? "UTC");
  const from = addDays(to, -13);
  const [steps, kcal] = await Promise.all([
    dailyRollup(token, "steps", from, to),
    dailyRollup(token, "active-energy-burned", from, to).catch(() => new Map<string, number>()),
  ]);
  const days = new Set([...steps.keys(), ...kcal.keys()]);
  const rows = [...days].map((day) => ({ user_id: userId, day, source: "google_health", steps: steps.get(day) ?? null, active_kcal: kcal.get(day) ?? null, updated_at: new Date().toISOString() }));
  if (rows.length) await admin.from("activity_logs").upsert(rows, { onConflict: "user_id,day,source" });
  await admin.from("wearable_connections").update({ last_sync_at: new Date().toISOString() }).eq("user_id", userId).eq("provider", "google_health");
  return { connected: true as const, days: rows.length };
}
