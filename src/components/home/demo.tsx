"use client";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { CalorieRing } from "@/components/calorie-ring";

type Item = { id: number; name: string; kcal: number; p: number; c: number; f: number };
const TARGET = { kcal: 2100, p: 130, c: 230, f: 70 };
const START: Item[] = [
  { id: 1, name: "Oats with berries", kcal: 380, p: 12, c: 62, f: 8 },
  { id: 2, name: "Grilled chicken bowl", kcal: 640, p: 48, c: 64, f: 18 },
];
const QUICK = [
  { name: "Banana", kcal: 105, p: 1, c: 27, f: 0 },
  { name: "2 eggs", kcal: 156, p: 12, c: 1, f: 11 },
  { name: "Avocado toast", kcal: 290, p: 7, c: 30, f: 16 },
  { name: "Protein shake", kcal: 160, p: 30, c: 6, f: 3 },
  { name: "Pizza slice", kcal: 285, p: 12, c: 36, f: 10 },
];

export function Demo() {
  const [items, setItems] = useState<Item[]>(START);
  const [nextId, setNextId] = useState(10);
  const sum = items.reduce((a, i) => ({ kcal: a.kcal + i.kcal, p: a.p + i.p, c: a.c + i.c, f: a.f + i.f }), { kcal: 0, p: 0, c: 0, f: 0 });
  const macros = [
    { name: "Protein", v: sum.p, t: TARGET.p, color: "var(--coral)" },
    { name: "Carbs", v: sum.c, t: TARGET.c, color: "var(--citrus)" },
    { name: "Fat", v: sum.f, t: TARGET.f, color: "var(--sky)" },
  ];

  return (
    <section id="demo" className="wrap section">
      <div className="section-head">
        <h2>Tap a food and watch your day fill up</h2>
        <p className="hint">A live demo with sample foods. Nothing is saved.</p>
      </div>
      <div className="demo glass">
        <div className="demo-ring">
          <CalorieRing eaten={sum.kcal} target={TARGET.kcal} />
          <div className="macros">
            {macros.map((m) => (
              <div className="macro" key={m.name}>
                <span>{m.name}</span>
                <div className="bar"><motion.b animate={{ width: `${Math.min(100, (m.v / m.t) * 100)}%` }} transition={{ type: "spring", stiffness: 80, damping: 18 }} style={{ background: m.color }} /></div>
                <span className="nowrap">{m.v} / {m.t} g</span>
              </div>
            ))}
          </div>
        </div>
        <div className="demo-log">
          <div className="quick" role="group" aria-label="Quick add">
            {QUICK.map((q) => (
              <motion.button key={q.name} className="btn" whileTap={{ scale: 0.92 }}
                onClick={() => { setItems((l) => [{ id: nextId, ...q }, ...l]); setNextId((n) => n + 1); }}>
                + {q.name}
              </motion.button>
            ))}
          </div>
          <ul className="log-list">
            <AnimatePresence initial={false}>
              {items.map((i) => (
                <motion.li key={i.id} layout className="log-item"
                  initial={{ opacity: 0, y: -16, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, x: 60, transition: { duration: 0.2 } }}
                  transition={{ type: "spring", stiffness: 260, damping: 24 }}>
                  <span>{i.name}</span>
                  <span className="nowrap">{i.kcal} kcal</span>
                  <button className="remove" aria-label={`Remove ${i.name}`} onClick={() => setItems((l) => l.filter((x) => x.id !== i.id))}>×</button>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
          <button className="btn" onClick={() => setItems(START)}>Reset demo</button>
        </div>
      </div>
    </section>
  );
}
