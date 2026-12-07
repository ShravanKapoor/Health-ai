"use client";
import { motion } from "motion/react";
import type { Insight } from "@/lib/insights";

const ICON = { good: "✓", watch: "!", info: "i" } as const;

export function InsightList({ items }: { items: Insight[] }) {
  return (
    <ul className="insights">
      {items.map((it, i) => (
        <motion.li key={it.title} className={`glass insight ${it.tone}`} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.08 * i, type: "spring", stiffness: 120, damping: 18 }}>
          <span className="badge" aria-hidden="true">{ICON[it.tone]}</span>
          <div><h3>{it.title}</h3><p>{it.body}</p></div>
        </motion.li>
      ))}
    </ul>
  );
}
