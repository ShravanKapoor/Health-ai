"use client";
import { motion, useMotionValue, useSpring } from "motion/react";

const features = [
  { t: "Calories and macros", d: "Search millions of foods, scan barcodes, save your favourite meals and copy yesterday in one tap.", c: "var(--mint)", icon: "ring" },
  { t: "AI photo logging", d: "Snap your plate and get foods and portions back to confirm. Coming in a later update.", c: "var(--coral)", icon: "camera" },
  { t: "Water and habits", d: "Glass-by-glass water tracking, streaks and gentle reminders that respect your evening.", c: "var(--sky)", icon: "drop" },
  { t: "Progress you can see", d: "Weight and calorie trends drawn as clean, animated charts, week by week.", c: "var(--citrus)", icon: "chart" },
  { t: "Wearables", d: "Steps, workouts and sleep from your tracker, so burned calories count too. Later this year.", c: "var(--sky)", icon: "watch" },
  { t: "Private by design", d: "Your data is locked to your account at the database level. Export or delete it any time.", c: "var(--mint)", icon: "lock" },
];

const icons: Record<string, React.ReactNode> = {
  ring: <><circle cx="12" cy="12" r="8" fill="none" strokeWidth="3" stroke="currentColor" opacity=".3" /><path d="M12 4a8 8 0 0 1 8 8" fill="none" strokeWidth="3" stroke="currentColor" strokeLinecap="round" /></>,
  camera: <><rect x="3" y="7" width="18" height="13" rx="3" fill="none" stroke="currentColor" strokeWidth="2" /><circle cx="12" cy="13.5" r="3.5" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M8 7l2-3h4l2 3" fill="none" stroke="currentColor" strokeWidth="2" /></>,
  drop: <path d="M12 3c3 4 6 7.5 6 11a6 6 0 0 1-12 0c0-3.5 3-7 6-11z" fill="none" stroke="currentColor" strokeWidth="2" />,
  chart: <path d="M4 18l5-6 4 3 7-9" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />,
  watch: <><rect x="6" y="6" width="12" height="12" rx="3.5" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M9 6V3h6v3M9 18v3h6v-3M12 9v3l2 1.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></>,
  lock: <><rect x="5" y="10" width="14" height="10" rx="3" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" strokeWidth="2" /></>,
};

function TiltCard({ f, i }: { f: (typeof features)[number]; i: number }) {
  const rx = useMotionValue(0);
  const ry = useMotionValue(0);
  const srx = useSpring(rx, { stiffness: 150, damping: 15 });
  const sry = useSpring(ry, { stiffness: 150, damping: 15 });
  return (
    <motion.article
      className="feature glass"
      style={{ rotateX: srx, rotateY: sry, transformPerspective: 900 }}
      initial={{ y: 40 }}
      whileInView={{ y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ delay: (i % 3) * 0.08, type: "spring", stiffness: 90, damping: 16 }}
      onPointerMove={(e) => {
        if (e.pointerType !== "mouse") return;
        const r = e.currentTarget.getBoundingClientRect();
        ry.set(((e.clientX - r.left) / r.width - 0.5) * 10);
        rx.set((0.5 - (e.clientY - r.top) / r.height) * 8);
      }}
      onPointerLeave={() => { rx.set(0); ry.set(0); }}
    >
      <span className="icon" style={{ color: f.c, background: `color-mix(in srgb, ${f.c} 16%, transparent)` }}>
        <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">{icons[f.icon]}</svg>
      </span>
      <h3>{f.t}</h3>
      <p>{f.d}</p>
    </motion.article>
  );
}

export function Features() {
  return (
    <section id="features" className="wrap section">
      <div className="section-head"><h2>Everything for a healthier day, in one calm place</h2></div>
      <div className="features">{features.map((f, i) => <TiltCard key={f.t} f={f} i={i} />)}</div>
    </section>
  );
}
