"use client";
import { motion } from "motion/react";
import type { Totals } from "@/lib/logs";
import type { Goal } from "@/lib/dal";

/** Protein, carbs and fat against their targets. A bar turns coral with a marker once it's past target. */
export function MacroBars({ totals, goal }: { totals: Totals; goal: Goal }) {
  const rows = [
    { n: "Protein", v: totals.protein, t: goal.protein_g, c: "var(--coral)" },
    { n: "Carbs", v: totals.carbs, t: goal.carbs_g, c: "var(--citrus)" },
    { n: "Fat", v: totals.fat, t: goal.fat_g, c: "var(--sky)" },
  ];
  return (
    <div className="macros">
      {rows.map((m) => {
        const pct = m.t > 0 ? Math.min(m.v / m.t, 1) : 0;
        return (
          <div className="macro" key={m.n}>
            <span>{m.n}</span>
            <div className="bar"><motion.b initial={{ width: 0 }} animate={{ width: `${pct * 100}%` }} transition={{ type: "spring", stiffness: 70, damping: 18 }} style={{ background: m.c }} /></div>
            <span className="nowrap">{m.v} / {m.t} g{m.v > m.t ? " ▲" : ""}</span>
          </div>
        );
      })}
    </div>
  );
}
