import type { Metadata } from "next";
import { getCurrentGoal, getProfile } from "@/lib/dal";
import { getRange } from "@/lib/logs";
import { getToday } from "@/lib/today";
import { addDays } from "@/lib/day";
import { FALLBACK_GOAL, kgToLb } from "@/lib/nutrition";
import { insights, streak, summarize, type DayStat } from "@/lib/insights";
import { InsightList } from "@/components/dashboard/insight-list";
import { StatTiles } from "@/components/dashboard/stat-tiles";
import { SetupNotice } from "@/components/dashboard/setup-notice";
import { BadgeGrid } from "@/components/dashboard/level-card";
import { getProgress } from "@/lib/activity";
import { getMoods } from "@/lib/logs";
import { moodInsight } from "@/lib/insights";
import { WeeklyEmail } from "@/components/dashboard/weekly-email";
import { Reminders } from "@/components/dashboard/reminders";
import { requireUser } from "@/lib/dal";

export const metadata: Metadata = { title: "Insights" };

export default async function InsightsPage() {
  const { today } = await getToday();
  const from = addDays(today, -6);
  const [{ profile }, g, data, longer] = await Promise.all([getProfile(), getCurrentGoal(), getRange(from, today), getRange(addDays(today, -59), today)]);
  const goal = g ?? FALLBACK_GOAL;
  const days: DayStat[] = Array.from({ length: 7 }, (_, i) => {
    const day = addDays(from, i);
    const d = data.days.get(day);
    return { day, kcal: d?.kcal ?? 0, protein: d?.protein ?? 0, carbs: d?.carbs ?? 0, fat: d?.fat ?? 0, entries: d?.entries ?? 0, water: data.water.get(day) ?? 0 };
  });
  const longDays: DayStat[] = Array.from({ length: 60 }, (_, i) => {
    const day = addDays(today, -59 + i);
    return { day, kcal: 0, protein: 0, carbs: 0, fat: 0, entries: longer.days.get(day)?.entries ?? 0, water: 0 };
  });
  const imperial = profile?.units === "imperial";
  const unit = imperial ? "lb" : "kg";
  const w = longer.weights;
  const weekW = w.filter((x) => x.logged_on >= from);
  const before = w.filter((x) => x.logged_on < from).at(-1);
  const startW = before ?? weekW[0];
  const endW = weekW.at(-1);
  let change = startW && endW && startW !== endW ? endW.weight_kg - startW.weight_kg : null;
  if (change !== null && imperial) change = kgToLb(change);

  const [progress, moods] = await Promise.all([getProgress(today, goal), getMoods(addDays(today, -29), today)]);
  const { supabase, user } = await requireUser();
  const { data: pref } = await supabase.from("profiles").select("weekly_email").eq("id", user.id).maybeSingle();
  const weekly = Boolean((pref as { weekly_email?: boolean } | null)?.weekly_email);
  const s = summarize(days);
  const list = insights(days, { kcal: goal.kcal_target, protein: goal.protein_g, carbs: goal.carbs_g, fat: goal.fat_g, water: goal.water_ml, goal: goal.goal }, change, unit);
  const kcals = s.protein * 4 + s.carbs * 4 + s.fat * 9 || 1;

  return (
    <div className="page">
      <header className="page-head">
        <div><p className="hint">Insights · last 7 days</p><h1>How your week went</h1></div>
        <a className="btn small" href="/dashboard/plan">✦ AI meal plan</a>
      </header>
      {!data.ready && <SetupNotice />}
      <StatTiles tiles={[
        { label: "Logging streak", value: streak(longDays), unit: "days", note: `Best ${progress.best} · Level ${progress.level}` },
        { label: "Average calories", value: Math.round(s.kcal), unit: "kcal", note: `Target ${goal.kcal_target.toLocaleString("en-US")} kcal` },
        { label: "Average protein", value: Math.round(s.protein), unit: "g", note: `Target ${goal.protein_g} g` },
      ]} />
      {s.loggedDays > 0 && (
        <section className="glass split-card">
          <h2>Where your calories came from</h2>
          <div className="split" role="img" aria-label="Share of calories from protein, carbs and fat">
            {[["Protein", s.protein * 4, "var(--coral)"], ["Carbs", s.carbs * 4, "var(--citrus)"], ["Fat", s.fat * 9, "var(--sky)"]].map(([n, v, c]) => (
              <span key={n as string} style={{ flexGrow: v as number, background: c as string }} title={`${n} ${Math.round(((v as number) / kcals) * 100)}%`} />
            ))}
          </div>
          <div className="split-legend">
            {[["Protein", s.protein * 4, "var(--coral)"], ["Carbs", s.carbs * 4, "var(--citrus)"], ["Fat", s.fat * 9, "var(--sky)"]].map(([n, v, c]) => (
              <span key={n as string}><i style={{ background: c as string }} />{n} <b className="nowrap">{Math.round(((v as number) / kcals) * 100)}%</b></span>
            ))}
          </div>
        </section>
      )}
      <InsightList items={[...list, ...moodInsight(moods, longer.days)]} />
      <h2 className="section-title">Badges <span className="hint">{progress.earned} of {progress.badges.length} earned · {progress.xp.toLocaleString("en-US")} XP</span></h2>
      <BadgeGrid badges={progress.badges} />
      <div className="settings-row">
        <WeeklyEmail on={weekly} email={user.email ?? "your email"} />
        <section className="glass tile"><Reminders /></section>
      </div>
      <p className="hint">These insights are general guidance from your own logs, not medical advice.</p>
    </div>
  );
}
