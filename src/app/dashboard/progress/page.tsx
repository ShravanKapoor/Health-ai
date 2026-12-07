import type { Metadata } from "next";
import Link from "next/link";
import { getCurrentGoal, getProfile } from "@/lib/dal";
import { getRange } from "@/lib/logs";
import { getToday } from "@/lib/today";
import { addDays } from "@/lib/day";
import { FALLBACK_GOAL, kgToLb } from "@/lib/nutrition";
import { CalorieBars, WeightLine } from "@/components/dashboard/charts";
import { SetupNotice } from "@/components/dashboard/setup-notice";
import { StatTiles } from "@/components/dashboard/stat-tiles";
import { Body3D } from "@/components/dashboard/body-3d";

export const metadata: Metadata = { title: "Progress" };
const RANGES = [30, 90, 180] as const;

export default async function ProgressPage({ searchParams }: { searchParams: Promise<{ range?: string }> }) {
  const { range: rq } = await searchParams;
  const range = RANGES.find((r) => String(r) === rq) ?? 90;
  const { today } = await getToday();
  const from = addDays(today, -(range - 1));
  const barFrom = addDays(today, -13);
  const [{ profile }, g, data] = await Promise.all([getProfile(), getCurrentGoal(), getRange(from, today)]);
  const goal = g ?? FALLBACK_GOAL;
  const imperial = profile?.units === "imperial";
  const unit = imperial ? "lb" : "kg";
  const conv = (kg: number) => Math.round((imperial ? kgToLb(kg) : kg) * 10) / 10;

  const bars = Array.from({ length: 14 }, (_, i) => {
    const day = addDays(barFrom, i);
    const d = data.days.get(day);
    return { day, kcal: Math.round(d?.kcal ?? 0), entries: d?.entries ?? 0 };
  });
  const points = data.weights.map((w) => ({ day: w.logged_on, v: conv(w.weight_kg) }));
  const start = conv(Number(goal.start_weight_kg));
  const latest = points.at(-1)?.v ?? start;
  const week = bars.slice(-7).filter((b) => b.entries > 0);
  const avgKcal = week.length ? Math.round(week.reduce((s, b) => s + b.kcal, 0) / week.length) : 0;
  const waterDays = [...data.water.entries()].filter(([d]) => d >= addDays(today, -6));
  const avgWater = waterDays.length ? Math.round(waterDays.reduce((s, [, ml]) => s + ml, 0) / waterDays.length) : 0;

  return (
    <div className="page">
      <header className="page-head">
        <div><p className="hint">Progress</p><h1>Your trends</h1></div>
      </header>
      {!data.ready && <SetupNotice />}

      <StatTiles tiles={[
        { label: "Current weight", value: latest, decimals: 1, unit, note: `${latest - start >= 0 ? "+" : "−"}${Math.abs(Math.round((latest - start) * 10) / 10)} ${unit} since start` },
        { label: "Avg calories, 7 days", value: avgKcal, unit: "kcal", note: week.length ? `${week.length} of 7 days logged` : "Nothing logged this week" },
        { label: "Avg water, 7 days", value: avgWater, unit: "ml", note: `Target ${goal.water_ml.toLocaleString("en-US")} ml` },
      ]} />

      <section className="glass chart-card">
        <h2>Your body in 3D</h2>
        <Body3D heightCm={Number(profile?.height_cm) || 170} startKg={Number(goal.start_weight_kg)} nowKg={data.weights.at(-1)?.weight_kg ?? Number(goal.start_weight_kg)} unit={imperial ? "lb" : "kg"} />
      </section>

      <section className="glass chart-card">
        <div className="tile-head">
          <div><h2>Weight</h2><p className="hint">{points.length ? `${points.length} weigh-in${points.length > 1 ? "s" : ""} in the last ${range} days` : "Log your weight on Today to start the line."}</p></div>
          <nav className="seg small" aria-label="Range">
            {RANGES.map((r) => <Link key={r} href={`/dashboard/progress?range=${r}`} scroll={false} className="seg-btn" aria-current={r === range ? "true" : undefined}>{r === 180 ? "6 mo" : `${r} d`}</Link>)}
          </nav>
        </div>
        <WeightLine points={points} start={start} unit={unit} from={from} to={today} />
      </section>

      <section className="glass chart-card">
        <div className="tile-head">
          <div><h2>Calories, last 14 days</h2><p className="hint">Mint is at or under your target; coral is over.</p></div>
        </div>
        <CalorieBars days={bars} target={goal.kcal_target} />
        <details className="table-view">
          <summary>Show as table</summary>
          <table>
            <thead><tr><th>Day</th><th>kcal</th><th>vs target</th></tr></thead>
            <tbody>{bars.map((b) => <tr key={b.day}><td>{b.day}</td><td>{b.entries ? b.kcal.toLocaleString("en-US") : "—"}</td><td>{b.entries ? (b.kcal - goal.kcal_target > 0 ? "+" : "") + (b.kcal - goal.kcal_target).toLocaleString("en-US") : "—"}</td></tr>)}</tbody>
          </table>
        </details>
      </section>
    </div>
  );
}
