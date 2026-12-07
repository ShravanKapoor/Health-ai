"use client";
import { animate, useInView, useReducedMotion } from "motion/react";
import { useEffect, useRef } from "react";

/** Counts from the previous value to the new one. */
export function AnimatedNumber({ value, duration = 0.8 }: { value: number; duration?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const prev = useRef(0);
  const inView = useInView(ref, { once: true });
  const reduce = useReducedMotion();

  useEffect(() => {
    const el = ref.current;
    if (!el || !inView) return;
    if (reduce) {
      el.textContent = value.toLocaleString("en-US");
      prev.current = value;
      return;
    }
    // Start from the number on screen, so a tap mid-animation never jumps.
    const controls = animate(prev.current, value, {
      duration,
      ease: [0.2, 0.8, 0.2, 1],
      onUpdate: (v) => { prev.current = v; el.textContent = Math.round(v).toLocaleString("en-US"); },
    });
    return () => controls.stop();
  }, [value, inView, reduce, duration]);

  return <span ref={ref} className="nowrap">{value.toLocaleString("en-US")}</span>;
}
