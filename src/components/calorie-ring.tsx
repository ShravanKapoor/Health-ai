"use client";
import { motion } from "motion/react";
import { AnimatedNumber } from "./animated-number";

type Props = { eaten: number; target: number; size?: number; label?: string };

/** The signature calorie ring: mint while under target, coral once over. */
export function CalorieRing({ eaten, target, size = 220, label }: Props) {
  const r = 84;
  const c = 2 * Math.PI * r;
  const pct = target > 0 ? Math.min(eaten / target, 1) : 0;
  const left = target - eaten;
  const over = left < 0;
  return (
    <div className="cal-ring" style={{ width: size, height: size }}>
      <svg viewBox="0 0 200 200" aria-hidden="true">
        <circle cx="100" cy="100" r={r} fill="none" stroke="var(--line)" strokeWidth="16" />
        <motion.circle
          cx="100" cy="100" r={r} fill="none" strokeWidth="16" strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c * (1 - pct), stroke: over ? "var(--coral)" : "var(--mint)" }}
          transition={{ type: "spring", stiffness: 60, damping: 16 }}
          transform="rotate(-90 100 100)"
        />
      </svg>
      <div className="ring-c" role="status" aria-live="polite">
        <strong><AnimatedNumber value={Math.abs(left)} /></strong>
        <span>{label ?? (over ? "kcal over" : "kcal left")}</span>
        <small>of <span className="nowrap">{target.toLocaleString("en-US")}</span></small>
      </div>
    </div>
  );
}
