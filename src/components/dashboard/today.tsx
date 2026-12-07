"use client";
import Link from "next/link";
import { motion } from "motion/react";
import { useOptimistic, useState, useTransition } from "react";
import { CalorieRing } from "@/components/calorie-ring";
import { AnimatedNumber } from "@/components/animated-number";
import { kgToLb } from "@/lib/nutrition";
import { MEALS, MEAL_LABEL, mealForHour, type Meal } from "@/lib/foods/types";
import type { Goal } from "@/lib/dal";
import type { FoodLog, Totals, WeightLog } from "@/lib/logs";
import { addWater, logWeight, undoWater } from "@/app/dashboard/actions";
import { FoodSheet } from "./food-sheet";
import { MacroBars } from "./macro-bars";
import { SetupNotice } from "./setup-notice";
import { MoodCard } from "./mood-card";
import { ActivityCard } from "./activity-card";
import { Body3D } from "./body-3d";
import { LevelCard, StreakChip } from "./level-card";
import type { Badge } from "@/lib/gamify";
import type { MoodLog } from "@/lib/logs";

const GOAL_LABEL = { lose: "Losing weight", maintain: "Staying steady", gain: "Building muscle" } as const;

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

type Props = {
  name: string; goal: Goal; units: "metric" | "imperial"; today: string; ready: boolean;
  foods: FoodLog[]; totals: Totals; waterMl: number; weight: WeightLog | null; prevWeight: WeightLog | null;
  mood: MoodLog | null;
  heightCm: number;
  activity: { available: boolean; ready: boolean; connected: boolean; lastSync: string | null; days: { day: string; steps: number | null; active_kcal: number | null }[] };
  progress: { level: number; xp: number; next: number; floor: number; pct: number; streak: number; badges: Badge[] };
};

const card = (i: number) => ({ initial: { opacity: 0, y: 24 }, animate: { opacity: 1, y: 0 }, transition: { delay: 0.05 * i, type: "spring" as const, stiffness: 120, damping: 18 } });

export function Today({ name, goal, units, today, ready, foods, totals, waterMl, weight, prevWeight, mood, progress, heightCm, activity }: Props) {
  const [sheet, setSheet] = useState<Meal | null>(null);
  const date = new Date().toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" });

  return (
    <div className="today">
      <header className="today-head">
        <div>
          <p className="hint" suppressHydrationWarning>{date}</p>
          <h1 suppressHydrationWarning>{greeting()}{name ? `, ${name}` : ""}</h1>
        </div>
        <div className="head-pills">
          <StreakChip streak={progress.streak} level={progress.level} />
          <span className="pill">{GOAL_LABEL[goal.goal]}</span>
        </div>
      </header>

      {!ready && <SetupNotice />}

      <div className="today-grid">
        <motion.section className="glass today-ring" {...card(0)}>
          <CalorieRing eaten={totals.kcal} target={goal.kcal_target} size={230} />
          <MacroBars totals={totals} goal={goal} />
          <motion.button className="btn btn-primary" onClick={() => setSheet(mealForHour(new Date().getHours()))} whileTap={{ scale: 0.96 }}>+ Log food</motion.button>
        </motion.section>

        <motion.section className="glass tile" {...card(1)}>
          <Water day={today} total={waterMl} target={goal.water_ml} />
        </motion.section>

        <motion.section className="glass tile" {...card(2)}>
          <Weight day={today} units={units} weight={weight} prev={prevWeight} start={Number(goal.start_weight_kg)} />
        </motion.section>

        <motion.section className="glass tile wide" {...card(3)}>
          <div className="tile-head">
            <h2>Meals</h2>
            <Link href="/dashboard/diary" className="link">Open diary →</Link>
          </div>
          <div className="soon-row">
            {MEALS.map((m) => {
              const list = foods.filter((f) => f.meal === m);
              const kcal = list.reduce((s, f) => s + f.kcal, 0);
              return (
                <motion.button key={m} className={`meal-slot${list.length ? " filled" : ""}`} onClick={() => setSheet(m)} whileHover={{ y: -3 }} whileTap={{ scale: 0.97 }}>
                  {MEAL_LABEL[m]}
                  <small className="nowrap">{list.length ? `${kcal.toLocaleString("en-US")} kcal · ${list.length} item${list.length > 1 ? "s" : ""}` : "+ Add"}</small>
                </motion.button>
              );
            })}
          </div>
        </motion.section>

        <motion.section className="glass tile" {...card(4)}>
          <MoodCard day={today} initial={mood} />
        </motion.section>

        <motion.section className="glass tile wide" {...card(5)}>
          <LevelCard {...progress} />
        </motion.section>

        <motion.section className="glass tile" {...card(6)}>
          <ActivityCard today={today} {...activity} />
        </motion.section>

        <motion.section className="glass tile wide" {...card(7)}>
          <div className="tile-head"><h2>Your body</h2><Link href="/dashboard/progress" className="link">Progress →</Link></div>
          <Body3D compact heightCm={heightCm} startKg={Number(goal.start_weight_kg)} nowKg={weight?.weight_kg ?? Number(goal.start_weight_kg)} unit={units === "imperial" ? "lb" : "kg"} />
        </motion.section>
      </div>

      <FoodSheet open={sheet !== null} onClose={() => setSheet(null)} day={today} meal={sheet ?? "snacks"} dayLabel="Today" />
    </div>
  );
}

function Water({ day, total, target }: { day: string; total: number; target: number }) {
  const [ml, change] = useOptimistic(total, (s, d: number) => Math.max(0, s + d));
  const [error, setError] = useState<string>();
  const [, start] = useTransition();
  const cups = Math.max(4, Math.min(16, Math.round(target / 250)));
  const full = ml / 250;

  const add = (d: number) => start(async () => {
    setError(undefined);
    change(d);
    const r = await addWater(day, d);
    if (!r.ok) setError(r.error);
  });
  const undo = () => start(async () => {
    setError(undefined);
    change(-250);
    const r = await undoWater(day);
    if (!r.ok) setError(r.error);
  });

  return (
    <>
      <div className="tile-head">
        <h2>Water</h2>
        <span className="nowrap"><b><AnimatedNumber value={ml} /></b> / {target.toLocaleString("en-US")} ml</span>
      </div>
      <div className="water" aria-label={`${ml} of ${target} ml`}>
        {Array.from({ length: cups }).map((_, i) => {
          const fill = Math.max(0, Math.min(1, full - i));
          return (
            <button key={i} className="glass-cup" onClick={() => add(250)} aria-label="Add a glass (250 ml)" tabIndex={i === 0 ? 0 : -1}>
              <motion.i initial={false} animate={{ height: `${fill * 100}%` }} transition={{ type: "spring", stiffness: 120, damping: 14, delay: i * 0.03 }} />
            </button>
          );
        })}
      </div>
      <div className="water-btns">
        <motion.button className="btn small" onClick={() => add(250)} whileTap={{ scale: 0.94 }}>+250 ml</motion.button>
        <motion.button className="btn small" onClick={() => add(500)} whileTap={{ scale: 0.94 }}>+500 ml</motion.button>
        <button className="btn small ghost" onClick={undo} disabled={ml <= 0}>Undo</button>
      </div>
      {error ? <p className="err-line" role="alert">{error}</p> : <p className="hint">{ml >= target ? "Target reached. Nice work." : `${(target - ml).toLocaleString("en-US")} ml to go.`}</p>}
    </>
  );
}

function Weight({ day, units, weight, prev, start: startKg }: { day: string; units: "metric" | "imperial"; weight: WeightLog | null; prev: WeightLog | null; start: number }) {
  const show = (kg: number) => (units === "imperial" ? Math.round(kgToLb(kg) * 10) / 10 : Math.round(kg * 10) / 10);
  const unit = units === "imperial" ? "lb" : "kg";
  const current = weight?.weight_kg ?? startKg;
  const [value, setValue] = useState(String(show(current)));
  const [error, setError] = useState<string>();
  const [saved, setSaved] = useState(false);
  const [pending, start] = useTransition();
  const loggedToday = weight?.logged_on === day;
  const base = loggedToday ? prev?.weight_kg ?? startKg : weight?.weight_kg ?? startKg;
  const diff = show(current) - show(base);

  const save = () => start(async () => {
    setError(undefined); setSaved(false);
    const v = Number(value.replace(",", "."));
    if (!Number.isFinite(v)) return setError("Enter a number.");
    const r = await logWeight(day, v, units);
    if (r.ok) setSaved(true); else setError(r.error);
  });

  return (
    <>
      <div className="tile-head">
        <h2>Weight</h2>
        <Link href="/dashboard/progress" className="link">Trend →</Link>
      </div>
      <p className="big-num nowrap"><AnimatedNumber value={show(current)} decimals={1} /> <small>{unit}</small></p>
      <p className="hint">
        {loggedToday ? "Logged today" : weight ? `Last weigh-in ${weight.logged_on}` : "Starting weight"}
        {(loggedToday || weight) && diff !== 0 ? <> · <b style={{ color: "var(--ink)" }}>{diff > 0 ? "+" : "−"}{Math.abs(Math.round(diff * 10) / 10)} {unit}</b></> : null}
      </p>
      <form className="weigh" onSubmit={(e) => { e.preventDefault(); save(); }}>
        <label className="sr-only" htmlFor="w-in">Today&apos;s weight in {unit}</label>
        <input id="w-in" inputMode="decimal" value={value} onChange={(e) => { setValue(e.target.value); setSaved(false); }} />
        <span>{unit}</span>
        <button className="btn small btn-primary" disabled={pending}>{pending ? "Saving" : saved ? "Saved ✓" : loggedToday ? "Update" : "Log"}</button>
      </form>
      {error && <p className="err-line" role="alert">{error}</p>}
    </>
  );
}
