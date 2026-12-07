"use client";
import { motion } from "motion/react";
import { CalorieRing } from "@/components/calorie-ring";
import { kgToLb } from "@/lib/nutrition";
import type { Goal } from "@/lib/dal";

const GOAL_LABEL = { lose: "Losing weight", maintain: "Staying steady", gain: "Building muscle" } as const;

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

export function Today({ name, goal, units }: { name: string; goal: Goal; units: "metric" | "imperial" }) {
  const macros = [
    { n: "Protein", t: goal.protein_g, c: "var(--coral)" },
    { n: "Carbs", t: goal.carbs_g, c: "var(--citrus)" },
    { n: "Fat", t: goal.fat_g, c: "var(--sky)" },
  ];
  const weight = units === "imperial" ? `${Math.round(kgToLb(Number(goal.start_weight_kg)))} lb` : `${Number(goal.start_weight_kg)} kg`;
  const date = new Date().toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" });
  const card = (i: number) => ({ initial: { opacity: 0, y: 24 }, animate: { opacity: 1, y: 0 }, transition: { delay: 0.05 * i, type: "spring" as const, stiffness: 120, damping: 18 } });

  return (
    <div className="today">
      <header className="today-head">
        <div>
          <p className="hint" suppressHydrationWarning>{date}</p>
          <h1 suppressHydrationWarning>{greeting()}{name ? `, ${name}` : ""}</h1>
        </div>
        <span className="pill">{GOAL_LABEL[goal.goal]}</span>
      </header>

      <div className="today-grid">
        <motion.section className="glass today-ring" {...card(0)}>
          <CalorieRing eaten={0} target={goal.kcal_target} size={230} />
          <div className="macros">
            {macros.map((m) => (
              <div className="macro" key={m.n}>
                <span>{m.n}</span>
                <div className="bar"><b style={{ width: "0%", background: m.c }} /></div>
                <span className="nowrap">0 / {m.t} g</span>
              </div>
            ))}
          </div>
        </motion.section>

        <motion.section className="glass tile" {...card(1)}>
          <h2>Water</h2>
          <div className="water">
            {Array.from({ length: 8 }).map((_, i) => <span key={i} className="glass-cup" aria-hidden="true" />)}
          </div>
          <p className="hint">Target <b className="nowrap">{(goal.water_ml / 1000).toFixed(1)} L</b> a day. Tracking arrives in the next update.</p>
        </motion.section>

        <motion.section className="glass tile" {...card(2)}>
          <h2>Starting point</h2>
          <p className="big-num nowrap">{weight}</p>
          <p className="hint">Your weight chart starts here once weigh-ins are added.</p>
        </motion.section>

        <motion.section className="glass tile wide" {...card(3)}>
          <h2>Your food diary is coming next</h2>
          <p className="hint">Search foods, scan barcodes and log meals in the next update. Your targets are saved and ready.</p>
          <div className="soon-row">
            {["Breakfast", "Lunch", "Dinner", "Snacks"].map((m) => <span key={m} className="meal-slot">{m}<small>0 kcal</small></span>)}
          </div>
        </motion.section>
      </div>
    </div>
  );
}
