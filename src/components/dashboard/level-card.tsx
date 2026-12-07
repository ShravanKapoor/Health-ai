"use client";
import Link from "next/link";
import { motion } from "motion/react";
import type { Badge } from "@/lib/gamify";
import { AnimatedNumber } from "@/components/animated-number";

type P = { level: number; xp: number; next: number; floor: number; pct: number; streak: number; badges: Badge[] };

export function StreakChip({ streak, level }: { streak: number; level: number }) {
  return (
    <motion.span className="pill streak" initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 300, damping: 18 }}>
      <motion.span animate={streak > 0 ? { scale: [1, 1.25, 1] } : {}} transition={{ repeat: Infinity, duration: 1.8, repeatDelay: 2 }} aria-hidden="true">🔥</motion.span>
      {streak}-day streak · Level {level}
    </motion.span>
  );
}

export function LevelCard({ level, xp, next, floor, pct, streak, badges }: P) {
  const nextBadge = badges.filter((b) => !b.earned).sort((a, b) => b.progress / b.goal - a.progress / a.goal)[0];
  const earned = badges.filter((b) => b.earned);
  return (
    <>
      <div className="tile-head">
        <h2>Level {level}</h2>
        <Link href="/dashboard/insights#badges" className="link">Badges →</Link>
      </div>
      <div className="xp">
        <div className="xp-bar"><motion.b initial={{ width: 0 }} animate={{ width: `${Math.round(pct * 100)}%` }} transition={{ type: "spring", stiffness: 60, damping: 16 }} /></div>
        <span className="hint nowrap"><b style={{ color: "var(--ink)" }}><AnimatedNumber value={xp} /></b> XP · {(next - xp).toLocaleString("en-US")} to level {level + 1}</span>
      </div>
      <div className="badge-strip">
        {earned.slice(-6).map((b, i) => <motion.span key={b.id} className="badge-mini" title={b.name} initial={{ scale: 0, rotate: -30 }} animate={{ scale: 1, rotate: 0 }} transition={{ delay: 0.2 + i * 0.06, type: "spring" }}>{b.icon}</motion.span>)}
        {earned.length === 0 && <span className="hint">No badges yet. Log a food to earn your first.</span>}
      </div>
      {nextBadge && <p className="hint">Next: <b style={{ color: "var(--ink)" }}>{nextBadge.icon} {nextBadge.name}</b> · {nextBadge.desc} ({nextBadge.progress}/{nextBadge.goal})</p>}
      <span className="sr-only">Current streak {streak} days; level floor {floor} XP</span>
    </>
  );
}

export function BadgeGrid({ badges }: { badges: Badge[] }) {
  return (
    <ul className="badges" id="badges">
      {badges.map((b, i) => (
        <motion.li key={b.id} className={`glass badge-card${b.earned ? " earned" : ""}`} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: i * 0.04 }} whileHover={{ y: -4, rotateX: 6, rotateY: -6 }} style={{ transformPerspective: 600 }}>
          <span className="badge-icon" aria-hidden="true">{b.icon}</span>
          <b>{b.name}</b>
          <span className="hint">{b.desc}</span>
          <div className="xp-bar small"><b style={{ width: `${(b.progress / b.goal) * 100}%` }} /></div>
          <span className="hint nowrap">{b.earned ? "Earned" : `${b.progress} / ${b.goal}`}</span>
        </motion.li>
      ))}
    </ul>
  );
}
