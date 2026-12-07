"use client";
import { motion } from "motion/react";
import { AnimatedNumber } from "@/components/animated-number";

type Tile = { label: string; value: number; unit: string; note: string; decimals?: number };

export function StatTiles({ tiles }: { tiles: Tile[] }) {
  return (
    <div className="stats">
      {tiles.map((t, i) => (
        <motion.div key={t.label} className="glass stat" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06, type: "spring", stiffness: 120, damping: 18 }}>
          <span className="hint">{t.label}</span>
          <strong className="nowrap"><AnimatedNumber value={t.value} decimals={t.decimals ?? 0} /> <small>{t.unit}</small></strong>
          <span className="hint">{t.note}</span>
        </motion.div>
      ))}
    </div>
  );
}
