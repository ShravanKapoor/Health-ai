"use client";
import { motion } from "motion/react";
import { useState, useTransition } from "react";
import { saveMood } from "@/app/dashboard/actions";

const MOODS = ["😞", "😕", "😐", "🙂", "😄"];
const MOOD_LABEL = ["Low", "Meh", "Okay", "Good", "Great"];

export function MoodCard({ day, initial }: { day: string; initial: { mood: number; energy: number; note: string | null } | null }) {
  const [mood, setMood] = useState(initial?.mood ?? 0);
  const [energy, setEnergy] = useState(initial?.energy ?? 0);
  const [note, setNote] = useState(initial?.note ?? "");
  const [state, setState] = useState<{ error?: string; saved?: boolean }>({ saved: !!initial });
  const [pending, start] = useTransition();

  const save = (m = mood, e = energy, n = note) => {
    if (!m || !e) return;
    start(async () => {
      const r = await saveMood(day, m, e, n);
      setState(r.ok ? { saved: true } : { error: r.error });
    });
  };

  return (
    <>
      <div className="tile-head">
        <h2>Mood & energy</h2>
        {state.saved && !pending && <motion.span className="hint" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>Saved ✓</motion.span>}
      </div>
      <div className="mood-row" role="radiogroup" aria-label="Mood">
        {MOODS.map((m, i) => (
          <motion.button key={m} role="radio" aria-checked={mood === i + 1} aria-label={MOOD_LABEL[i]} className="mood-btn"
            onClick={() => { setMood(i + 1); setState({}); save(i + 1, energy, note); }}
            whileHover={{ scale: 1.15, rotate: -6 }} whileTap={{ scale: 0.9 }} animate={{ scale: mood === i + 1 ? 1.12 : 1 }}>
            {m}
          </motion.button>
        ))}
      </div>
      <div className="energy-row" role="radiogroup" aria-label="Energy">
        <span className="hint">Energy</span>
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} role="radio" aria-checked={energy === n} aria-label={`Energy ${n} of 5`} className={`bolt${energy >= n ? " on" : ""}`} onClick={() => { setEnergy(n); setState({}); save(mood, n, note); }}>
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M13 2L4 14h7l-1 8 9-12h-7z" /></svg>
          </button>
        ))}
      </div>
      {mood > 0 && energy > 0 ? (
        <form className="weigh" onSubmit={(e) => { e.preventDefault(); save(); }}>
          <label className="sr-only" htmlFor="mood-note">Note</label>
          <input id="mood-note" value={note} maxLength={200} placeholder="Add a note (optional)" onChange={(e) => { setNote(e.target.value); setState({}); }} style={{ flex: 1, width: "auto" }} />
          <button className="btn small" disabled={pending}>Save</button>
        </form>
      ) : <p className="hint">Tap how you feel, then your energy.</p>}
      {state.error && <p className="err-line" role="alert">{state.error}</p>}
    </>
  );
}
