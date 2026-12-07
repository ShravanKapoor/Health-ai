"use client";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { useOptimistic, useState, useTransition } from "react";
import { deleteFood } from "@/app/dashboard/actions";
import { MEALS, MEAL_LABEL, mealForHour, type Meal } from "@/lib/foods/types";
import type { FoodLog, Totals } from "@/lib/logs";
import type { Goal } from "@/lib/dal";
import { FoodSheet } from "./food-sheet";
import { MacroBars } from "./macro-bars";
import { SetupNotice } from "./setup-notice";
import { AnimatedNumber } from "@/components/animated-number";

type Props = { day: string; today: string; label: string; prev: string; next: string | null; foods: FoodLog[]; totals: Totals; goal: Goal; ready: boolean };

export function Diary({ day, today, label, prev, next, foods, totals, goal, ready }: Props) {
  const [sheet, setSheet] = useState<Meal | null>(null);
  const [error, setError] = useState<string>();
  const [, start] = useTransition();
  const [rows, removeRow] = useOptimistic(foods, (s, id: number) => s.filter((f) => f.id !== id));

  const remove = (id: number) => start(async () => {
    setError(undefined);
    removeRow(id);
    const r = await deleteFood(id);
    if (!r.ok) setError(r.error);
  });

  const left = goal.kcal_target - totals.kcal;

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <p className="hint">Food diary</p>
          <h1>{label}</h1>
        </div>
        <nav className="day-nav" aria-label="Change day">
          <Link className="icon-btn" href={`/dashboard/diary?date=${prev}`} aria-label="Previous day" scroll={false}><Chevron dir="left" /></Link>
          {day !== today && <Link className="btn small" href="/dashboard/diary" scroll={false}>Today</Link>}
          {next ? <Link className="icon-btn" href={`/dashboard/diary?date=${next}`} aria-label="Next day" scroll={false}><Chevron dir="right" /></Link> : <span className="icon-btn" aria-disabled="true"><Chevron dir="right" /></span>}
        </nav>
      </header>

      {!ready && <SetupNotice />}

      <motion.section className="glass diary-sum" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
        <div className="sum-kcal">
          <span className="hint">Eaten</span>
          <strong><AnimatedNumber value={totals.kcal} /></strong>
          <span className="hint nowrap">of {goal.kcal_target.toLocaleString("en-US")} kcal · <b style={{ color: left < 0 ? "var(--coral)" : "var(--mint)" }}>{Math.abs(left).toLocaleString("en-US")} {left < 0 ? "over" : "left"}</b></span>
        </div>
        <MacroBars totals={totals} goal={goal} />
      </motion.section>

      {error && <p className="notice error" role="alert">{error}</p>}

      <div className="meals">
        {MEALS.map((m, i) => {
          const list = rows.filter((f) => f.meal === m);
          const kcal = list.reduce((s, f) => s + f.kcal, 0);
          return (
            <motion.section key={m} className="glass meal" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 * (i + 1), type: "spring", stiffness: 120, damping: 18 }}>
              <header>
                <h2>{MEAL_LABEL[m]}</h2>
                <span className="nowrap meal-kcal">{kcal.toLocaleString("en-US")} kcal</span>
              </header>
              <ul>
                <AnimatePresence initial={false}>
                  {list.map((f) => (
                    <motion.li key={f.id} layout initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0, x: 40 }} className="entry">
                      <div className="entry-main">
                        <b>{f.name}</b>
                        <span className="hint">{qtyLabel(f)} · P {Math.round(f.protein_g)} · C {Math.round(f.carbs_g)} · F {Math.round(f.fat_g)}</span>
                      </div>
                      <span className="nowrap entry-kcal">{f.kcal}</span>
                      <button className="icon-btn del" onClick={() => remove(f.id)} aria-label={`Remove ${f.name}`}><Trash /></button>
                    </motion.li>
                  ))}
                </AnimatePresence>
              </ul>
              <button className="add-row" onClick={() => setSheet(m)}>+ Add to {MEAL_LABEL[m].toLowerCase()}</button>
            </motion.section>
          );
        })}
      </div>

      <motion.button className="fab btn btn-primary" onClick={() => setSheet(day === today ? mealForHour(new Date().getHours()) : "snacks")} whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.95 }}>+ Add food</motion.button>
      <FoodSheet open={sheet !== null} onClose={() => setSheet(null)} day={day} meal={sheet ?? "snacks"} dayLabel={label} />
    </div>
  );
}

function qtyLabel(f: FoodLog) {
  const s = f.serving ?? "serving";
  if (s === "100 g") return `${Math.round(f.quantity * 100)} g`;
  return f.quantity === 1 ? s : `${f.quantity} × ${s}`;
}

export const Chevron = ({ dir }: { dir: "left" | "right" }) => <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d={dir === "left" ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7"} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>;
const Trash = () => <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h14M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>;
