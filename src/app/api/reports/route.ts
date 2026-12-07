import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { siteUrl } from "@/lib/supabase/env";
import { addDays, todayIn } from "@/lib/day";
import { insights, summarize, type DayStat } from "@/lib/insights";
import { currentStreak, levelFor } from "@/lib/gamify";
import { kgToLb } from "@/lib/nutrition";
import { renderReport } from "@/lib/email/report";
import { sendEmail } from "@/lib/email/send";
import { unsubToken } from "@/lib/email/token";

export const maxDuration = 300;

/** Weekly report job, called by GitHub Actions on Monday mornings with the CRON_SECRET. */
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const admin = createAdminClient();
  if (!admin) return NextResponse.json({ error: "SUPABASE_SECRET_KEY missing." }, { status: 503 });

  const today = todayIn("UTC");
  const { data: people, error } = await admin.from("profiles").select("id, display_name, units, last_report_on").eq("weekly_email", true).or(`last_report_on.is.null,last_report_on.lt.${addDays(today, -5)}`).limit(250);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const end = addDays(today, -1);
  const start = addDays(end, -6);
  const fmt = (d: string) => new Date(d + "T12:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
  let sent = 0, failed = 0;

  for (const p of people ?? []) {
    try {
      const [{ data: u }, foods, water, weights, goal, streakRows] = await Promise.all([
        admin.auth.admin.getUserById(p.id),
        admin.from("food_logs").select("eaten_on, kcal, protein_g, carbs_g, fat_g").eq("user_id", p.id).gte("eaten_on", start).lte("eaten_on", end),
        admin.from("water_logs").select("logged_on, ml").eq("user_id", p.id).gte("logged_on", start).lte("logged_on", end),
        admin.from("weight_logs").select("logged_on, weight_kg").eq("user_id", p.id).lte("logged_on", end).order("logged_on", { ascending: false }).limit(30),
        admin.from("goals").select("goal, kcal_target, protein_g, carbs_g, fat_g, water_ml").eq("user_id", p.id).order("starts_on", { ascending: false }).limit(1).maybeSingle(),
        admin.from("food_logs").select("eaten_on").eq("user_id", p.id).gte("eaten_on", addDays(today, -120)).limit(5000),
      ]);
      const email = u.user?.email;
      if (!email || !goal.data) continue;
      const days: DayStat[] = Array.from({ length: 7 }, (_, i) => {
        const day = addDays(start, i);
        const fs = (foods.data ?? []).filter((f) => f.eaten_on === day);
        return { day, entries: fs.length, kcal: fs.reduce((s, f) => s + Number(f.kcal), 0), protein: fs.reduce((s, f) => s + Number(f.protein_g), 0), carbs: fs.reduce((s, f) => s + Number(f.carbs_g), 0), fat: fs.reduce((s, f) => s + Number(f.fat_g), 0), water: (water.data ?? []).filter((w) => w.logged_on === day).reduce((s, w) => s + w.ml, 0) };
      });
      const s = summarize(days);
      const ws = weights.data ?? [];
      const inWeek = ws.filter((w) => w.logged_on >= start);
      const before = ws.find((w) => w.logged_on < start);
      const first = before ?? inWeek.at(-1);
      let change = inWeek[0] && first && inWeek[0] !== first ? Number(inWeek[0].weight_kg) - Number(first.weight_kg) : null;
      const imperial = p.units === "imperial";
      if (change !== null && imperial) change = kgToLb(change);
      const g = goal.data;
      const tips = insights(days, { kcal: g.kcal_target, protein: g.protein_g, carbs: g.carbs_g, fat: g.fat_g, water: g.water_ml, goal: g.goal }, change, imperial ? "lb" : "kg");
      const tip = tips.find((t) => t.tone === "watch") ?? tips[0];
      const logged = new Set((streakRows.data ?? []).map((r) => r.eaten_on as string));
      const xpApprox = logged.size * 20;
      const unsub = `${siteUrl()}/api/reports/unsubscribe?u=${p.id}&t=${unsubToken(p.id)}`;
      const r = renderReport({
        name: (p.display_name ?? "").split(" ")[0], weekLabel: `${fmt(start)} – ${fmt(end)}`, siteUrl: siteUrl(), unsubscribeUrl: unsub,
        loggedDays: s.loggedDays, avgKcal: s.kcal, kcalTarget: g.kcal_target, avgProtein: s.protein, proteinTarget: g.protein_g,
        avgWater: s.water, waterTarget: g.water_ml, weightChange: change, unit: imperial ? "lb" : "kg",
        streak: Math.max(currentStreak(logged, today), 0), level: levelFor(xpApprox).level, topTip: tip ? `${tip.title}. ${tip.body}` : "Log your meals most days this week.",
      });
      await sendEmail({ to: email, subject: r.subject, html: r.html, text: r.text, unsubscribe: unsub });
      await admin.from("profiles").update({ last_report_on: today }).eq("id", p.id);
      sent++;
    } catch (e) {
      failed++;
      console.error("[reports] failed for a user", (e as Error).message.slice(0, 200));
    }
  }
  return NextResponse.json({ ok: true, candidates: people?.length ?? 0, sent, failed });
}
