"use client";
import Link from "next/link";
import { motion, useMotionValue, useSpring, useTransform, type MotionValue, type Variants } from "motion/react";

const words = "Calorie tracking that feels alive".split(" ");
const container: Variants = { show: { transition: { staggerChildren: 0.08, delayChildren: 0.1 } } };
const word: Variants = {
  hidden: { y: "110%", rotate: 4 },
  show: { y: "0%", rotate: 0, transition: { type: "spring", stiffness: 120, damping: 18 } },
};

export function Hero() {
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 60, damping: 14 });
  const sy = useSpring(my, { stiffness: 60, damping: 14 });
  const orbX = useTransform(sx, (v) => v * 40);
  const orbY = useTransform(sy, (v) => v * 30);
  const shineX = useTransform(sx, (v) => `${50 - v * 30}%`);
  const shineY = useTransform(sy, (v) => `${35 - v * 25}%`);
  const chipX = useTransform(sx, (v) => v * -24);
  const chipY = useTransform(sy, (v) => v * -18);

  return (
    <section
      className="hero wrap"
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        mx.set((e.clientX - r.left) / r.width - 0.5);
        my.set((e.clientY - r.top) / r.height - 0.5);
      }}
      onPointerLeave={() => { mx.set(0); my.set(0); }}
    >
      <div className="hero-copy">
        <motion.h1 variants={container} initial="hidden" animate="show" aria-label={words.join(" ")}>
          {words.map((w, i) => (
            <span className="word-mask" key={i} aria-hidden="true">
              <motion.span className="word" variants={word}>{w}</motion.span>{" "}
            </span>
          ))}
        </motion.h1>
        <motion.p className="hero-lead" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6, duration: 0.6 }}>
          Log a meal in seconds and watch your day fill up. Calories, protein, carbs and fat in one glance, or just snap a photo and let AI log it. Free.
        </motion.p>
        <motion.div className="hero-ctas" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.75, duration: 0.6 }}>
          <Link href="/signup" className="btn btn-primary">Start tracking free</Link>
          <a href="#demo" className="btn">Try the demo</a>
        </motion.div>
      </div>

      <div className="hero-art" aria-hidden="true">
        <motion.div className="orb" style={{ x: orbX, y: orbY }} initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 50, damping: 14, delay: 0.2 }}>
          <motion.div className="orb-shine" style={{ left: shineX, top: shineY }} />
          <div className="orb-ring" />
        </motion.div>
        <FloatCard cls="f1" x={chipX} y={chipY} bob={-10} dur={5} delay={0} color="var(--mint)"><b>1,240</b> kcal left</FloatCard>
        <FloatCard cls="f2" x={chipX} y={chipY} bob={12} dur={6} delay={0.6} color="var(--coral)">Protein <b>92 g</b></FloatCard>
        <FloatCard cls="f3" x={chipX} y={chipY} bob={-8} dur={4.5} delay={1.1} color="var(--sky)">Water <b>1.6 L</b></FloatCard>
      </div>
    </section>
  );
}

function FloatCard(props: { cls: string; x: MotionValue<number>; y: MotionValue<number>; bob: number; dur: number; delay: number; color: string; children: React.ReactNode }) {
  return (
    <motion.div className={`float-wrap ${props.cls}`} style={{ x: props.x, y: props.y }} initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.5 + props.delay, type: "spring", stiffness: 90, damping: 14 }}>
      <motion.div className="float-card glass" animate={{ y: [0, props.bob, 0] }} transition={{ duration: props.dur, repeat: Infinity, ease: "easeInOut", delay: props.delay }}>
        <span className="dot" style={{ background: props.color }} />
        <div>{props.children}</div>
      </motion.div>
    </motion.div>
  );
}
