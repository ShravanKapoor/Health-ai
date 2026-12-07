import { NextResponse, type NextRequest } from "next/server";
import * as webpush from "web-push";
import { createAdminClient } from "@/lib/supabase/admin";
import { localHour, pickReminder, type Prefs } from "@/lib/reminders";
import { todayIn } from "@/lib/day";

export const maxDuration = 60;

/** Called hourly by GitHub Actions with the CRON_SECRET. Sends at most one reminder per device per hour. */
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const pub = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const priv = process.env.VAPID_PRIVATE_KEY;
  const admin = createAdminClient();
  if (!pub || !priv || !admin) return NextResponse.json({ error: "Reminders aren't configured (VAPID keys or SUPABASE_SECRET_KEY missing)." }, { status: 503 });
  webpush.setVapidDetails(process.env.VAPID_SUBJECT || "https://github.com/ShravanKapoor/Health-ai", pub, priv);

  const { data: subs, error } = await admin.from("push_subscriptions").select("id, user_id, endpoint, p256dh, auth, tz, prefs").limit(5000);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  let sent = 0, removed = 0;
  const byUser = new Map<string, typeof subs>();
  for (const s of subs ?? []) byUser.set(s.user_id, [...(byUser.get(s.user_id) ?? []), s]);

  for (const [userId, list] of byUser) {
    const tz = list[0].tz || "UTC";
    const hour = localHour(tz);
    if (![8, 10, 11, 14, 16, 19, 21].includes(hour)) continue;
    const day = todayIn(tz);
    const [foods, water, weight, goal] = await Promise.all([
      admin.from("food_logs").select("meal").eq("user_id", userId).eq("eaten_on", day),
      admin.from("water_logs").select("ml").eq("user_id", userId).eq("logged_on", day),
      admin.from("weight_logs").select("logged_on").eq("user_id", userId).eq("logged_on", day).maybeSingle(),
      admin.from("goals").select("water_ml").eq("user_id", userId).order("starts_on", { ascending: false }).limit(1).maybeSingle(),
    ]);
    const state = {
      hour,
      meals: new Set((foods.data ?? []).map((f) => f.meal as string)),
      waterMl: (water.data ?? []).reduce((s, w) => s + (w.ml as number), 0),
      waterTarget: (goal.data?.water_ml as number) || 2000,
      weighedToday: !!weight.data,
    };
    for (const s of list) {
      const r = pickReminder(state, { meals: true, water: true, weigh: true, ...(s.prefs as Partial<Prefs>) });
      if (!r) continue;
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(r), { TTL: 3600, urgency: "normal" });
        sent++;
      } catch (e) {
        const code = (e as { statusCode?: number }).statusCode;
        if (code === 404 || code === 410) { await admin.from("push_subscriptions").delete().eq("id", s.id); removed++; }
      }
    }
  }
  return NextResponse.json({ ok: true, users: byUser.size, sent, removed });
}
