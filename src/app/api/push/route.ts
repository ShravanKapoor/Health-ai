import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { allow, RULES } from "@/lib/rate-limit";

const sub = z.object({
  endpoint: z.string().url().max(1000).startsWith("https://"),
  keys: z.object({ p256dh: z.string().min(10).max(200), auth: z.string().min(8).max(100) }),
  tz: z.string().max(60).optional(),
  prefs: z.object({ meals: z.boolean(), water: z.boolean(), weigh: z.boolean() }).optional(),
});

async function user() {
  if (!isSupabaseConfigured) return null;
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  return data.user ? { supabase, id: data.user.id } : null;
}

/** Save (or update) this browser's push subscription. */
export async function POST(req: NextRequest) {
  const u = await user();
  if (!u) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  if (!(await allow(u.supabase, RULES.writes, { userId: u.id }))) return NextResponse.json({ error: "Too many requests." }, { status: 429 });
  const p = sub.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "Bad subscription." }, { status: 400 });
  const { endpoint, keys, tz, prefs } = p.data;
  let zone = "UTC";
  try { if (tz) { new Intl.DateTimeFormat("en", { timeZone: tz }); zone = tz; } } catch { /* keep UTC */ }
  // An endpoint belongs to one browser; drop it from any other account first (own rows only are visible).
  const { error } = await u.supabase.from("push_subscriptions").upsert(
    { user_id: u.id, endpoint, p256dh: keys.p256dh, auth: keys.auth, tz: zone, ...(prefs ? { prefs } : {}) },
    { onConflict: "endpoint" },
  );
  if (error) return NextResponse.json({ error: error.code === "PGRST205" || error.code === "42P01" ? "Run supabase/migrations/0005_push.sql first." : "Couldn't save reminders." }, { status: 500 });
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: NextRequest) {
  const u = await user();
  if (!u) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const body = await req.json().catch(() => null);
  const endpoint = typeof body?.endpoint === "string" ? body.endpoint : "";
  await u.supabase.from("push_subscriptions").delete().eq("user_id", u.id).eq("endpoint", endpoint);
  return NextResponse.json({ ok: true });
}
