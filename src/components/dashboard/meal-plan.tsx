"use client";
import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { addFoods } from "@/app/dashboard/actions";
import { DIETS, REGIONS, type Plan, type PlanPrefs } from "@/lib/ai/plan";
import { MEAL_LABEL, type Meal } from "@/lib/foods/types";
import type { Goal } from "@/lib/dal";
import { FormMessage } from "@/components/auth/auth-shell";

type Props = { today: string; week: string; planWeek: string | null; plan: Plan | null; prefs: PlanPrefs | null; goal: Goal; setupNeeded: boolean };
const DAY_NAMES = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function MealPlan({ today, week, planWeek, plan, prefs, goal, setupNeeded }: Props) {
  const router = useRouter();
  const todayIdx = (new Date(today + "T12:00:00Z").getUTCDay() + 6) % 7;
  const [sel, setSel] = useState(todayIdx);
  const [form, setForm] = useState<PlanPrefs>(prefs ?? { diet: "veg", region: "any", notes: "" });
  const [editing, setEditing] = useState(!plan);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [logged, setLogged] = useState<string[]>([]);
  const [pending, start] = useTransition();

  const generate = async () => {
    setBusy(true); setError(undefined);
    try {
      const res = await fetch("/api/ai/plan", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Couldn't make a plan.");
      setEditing(false);
      router.refresh();
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  };

  const logMeal = (meal: Meal, items: Plan["days"][number]["meals"][number]["items"], key: string) => start(async () => {
    setError(undefined);
    const r = await addFoods(items.map((i) => ({ day: today, meal, name: i.name, brand: "Meal plan", serving: i.portion.slice(0, 60), quantity: 1, kcal: i.kcal, protein: i.protein, carbs: i.carbs, fat: i.fat, source: "custom" as const })));
    if (r.ok) setLogged((l) => [...l, key]); else setError(r.error);
  });

  const day = plan?.days[sel];
  const dayKcal = day ? Math.round(day.meals.flatMap((m) => m.items).reduce((s, i) => s + i.kcal, 0)) : 0;
  const dayProtein = day ? Math.round(day.meals.flatMap((m) => m.items).reduce((s, i) => s + i.protein, 0)) : 0;

  return (
    <div className="page">
      <header className="page-head">
        <div><p className="hint">AI meal plan{planWeek && planWeek !== week ? " · from an earlier week" : ""}</p><h1>Your week of meals</h1></div>
        {plan && !editing && <button className="btn small" onClick={() => setEditing(true)}>New plan</button>}
      </header>
      {setupNeeded && <p className="notice error">Meal plans need <code>supabase/migrations/0006_ai.sql</code>. Run it in the Supabase SQL Editor, then reload.</p>}

      <AnimatePresence initial={false}>
        {editing && (
          <motion.section className="glass plan-form" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}>
            <h2>Tell the planner what you eat</h2>
            <p className="hint">Built around your {goal.kcal_target.toLocaleString("en-US")} kcal and {goal.protein_g} g protein targets.</p>
            <div className="chips" role="radiogroup" aria-label="Diet">
              {(Object.keys(DIETS) as (keyof typeof DIETS)[]).map((d) => <button key={d} role="radio" aria-checked={form.diet === d} className="chip" onClick={() => setForm({ ...form, diet: d })}>{DIETS[d]}</button>)}
            </div>
            <div className="plan-row">
              <div className="field"><label htmlFor="region">Cuisine</label>
                <select id="region" value={form.region} onChange={(e) => setForm({ ...form, region: e.target.value as PlanPrefs["region"] })}>
                  {(Object.keys(REGIONS) as (keyof typeof REGIONS)[]).map((r) => <option key={r} value={r}>{REGIONS[r]}</option>)}
                </select>
              </div>
              <div className="field"><label htmlFor="notes">Anything else? (optional)</label>
                <input id="notes" value={form.notes} maxLength={200} placeholder="e.g. no mushrooms, student budget, office lunch box" onChange={(e) => setForm({ ...form, notes: e.target.value })} />
              </div>
            </div>
            <FormMessage error={error} />
            <div className="sheet-actions">
              {plan && <button className="btn" onClick={() => setEditing(false)}>Cancel</button>}
              <motion.button className="btn btn-primary" onClick={generate} disabled={busy} whileTap={{ scale: 0.97 }}>
                {busy && <span className="spinner" aria-hidden="true" />}{busy ? "Cooking up your week… (about 20 s)" : "Make my plan"}
              </motion.button>
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      {plan && day && (
        <>
          <nav className="day-tabs" aria-label="Day">
            {DAY_NAMES.map((d, i) => (
              <button key={d} className="seg-btn" aria-current={sel === i ? "true" : undefined} onClick={() => setSel(i)}>
                {sel === i && <motion.span layoutId="plan-day" className="seg-pill" />}
                <span>{d}{i === todayIdx ? " •" : ""}</span>
              </button>
            ))}
          </nav>
          <motion.div key={sel} className="plan-sum glass" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <b className="nowrap">{dayKcal.toLocaleString("en-US")} kcal</b>
            <span className="hint">Target {goal.kcal_target.toLocaleString("en-US")} · protein {dayProtein} g of {goal.protein_g} g</span>
          </motion.div>
          {!error ? null : <FormMessage error={error} />}
          <div className="meals">
            {day.meals.map((m, i) => {
              const key = `${sel}-${m.meal}`;
              const kcal = Math.round(m.items.reduce((s, x) => s + x.kcal, 0));
              return (
                <motion.section key={key} className="glass meal" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}>
                  <header><h2>{MEAL_LABEL[m.meal]}</h2><span className="nowrap meal-kcal">{kcal} kcal</span></header>
                  <ul>
                    {m.items.map((x) => (
                      <li key={x.name} className="entry">
                        <div className="entry-main"><b>{x.name}</b><span className="hint">{x.portion} · P {Math.round(x.protein)} · C {Math.round(x.carbs)} · F {Math.round(x.fat)}</span></div>
                        <span className="nowrap entry-kcal">{Math.round(x.kcal)}</span>
                      </li>
                    ))}
                  </ul>
                  <button className="add-row" disabled={pending || logged.includes(key)} onClick={() => logMeal(m.meal, m.items, key)}>
                    {logged.includes(key) ? "Logged to today ✓" : `+ Log as today's ${MEAL_LABEL[m.meal].toLowerCase()}`}
                  </button>
                </motion.section>
              );
            })}
          </div>
          {plan.tips.length > 0 && (
            <section className="glass tile">
              <h2>Tips for this week</h2>
              <ul className="tips">{plan.tips.map((t) => <li key={t}>{t}</li>)}</ul>
            </section>
          )}
          <p className="hint">AI-generated plan. Check portions against your appetite and any medical advice you follow.</p>
        </>
      )}
    </div>
  );
}
