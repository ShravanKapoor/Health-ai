"use client";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState, useTransition } from "react";
import { addFoods } from "@/app/dashboard/actions";
import { searchBuiltin } from "@/lib/foods/builtin";
import { parsePhrase } from "@/lib/foods/parse";
import { MEAL_LABEL, scale, type Food, type Meal } from "@/lib/foods/types";
import { FormMessage } from "@/components/auth/auth-shell";

type Rec = { start: () => void; stop: () => void; abort: () => void; lang: string; interimResults: boolean; continuous: boolean; onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null; onend: (() => void) | null; onerror: ((e: { error: string }) => void) | null };
type Row = { key: string; said: string; food: Food | null; qty: number; on: boolean };

function getRecognition(): Rec | null {
  const W = window as unknown as { SpeechRecognition?: new () => Rec; webkitSpeechRecognition?: new () => Rec };
  const C = W.SpeechRecognition ?? W.webkitSpeechRecognition;
  return C ? new C() : null;
}

async function match(text: string): Promise<Food | null> {
  const local = searchBuiltin(text, 1)[0];
  if (local) return local;
  try {
    const res = await fetch(`/api/foods?q=${encodeURIComponent(text)}`);
    if (!res.ok) return null;
    const data = await res.json();
    return (data.foods?.[0] as Food) ?? null;
  } catch { return null; }
}

/** Say (or type) everything you ate in one go; we match each item and add them together. */
export function VoiceStep({ day, meal, onBack, onDone }: { day: string; meal: Meal; onBack: () => void; onDone: () => void }) {
  const [text, setText] = useState("");
  const [listening, setListening] = useState(false);
  const [supported] = useState(() => typeof window !== "undefined" && !!getRecognition());
  const [rows, setRows] = useState<Row[]>([]);
  const [matching, setMatching] = useState(false);
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();
  const rec = useRef<Rec | null>(null);

  useEffect(() => () => rec.current?.abort(), []);

  const listen = () => {
    setError(undefined);
    if (listening) { rec.current?.stop(); return; }
    const r = getRecognition();
    if (!r) return;
    r.lang = navigator.language?.startsWith("en") ? navigator.language : "en-IN";
    r.interimResults = true;
    r.continuous = false;
    r.onresult = (e) => {
      let s = "";
      for (let i = 0; i < e.results.length; i++) s += e.results[i][0].transcript;
      setText(s);
    };
    r.onerror = (e) => setError(e.error === "not-allowed" ? "Microphone permission was denied. Allow it in your browser, or type instead." : e.error === "no-speech" ? "I didn't catch anything. Try again." : "Voice input stopped. You can type instead.");
    r.onend = () => setListening(false);
    rec.current = r;
    r.start();
    setListening(true);
    navigator.vibrate?.(30);
  };

  const find = async (phrase = text) => {
    const items = parsePhrase(phrase);
    if (!items.length) { setError("Say or type what you ate, like “two eggs and a banana”."); return; }
    setMatching(true); setError(undefined);
    const out = await Promise.all(items.map(async (it, i) => {
      const food = await match(it.text);
      const qty = food && it.grams && food.grams ? it.grams / food.grams : it.qty;
      return { key: `${i}-${it.text}`, said: it.text, food, qty: Math.round(qty * 100) / 100, on: !!food };
    }));
    setRows(out);
    setMatching(false);
  };

  // Look items up as soon as speech ends.
  const wasListening = useRef(false);
  useEffect(() => {
    if (wasListening.current && !listening && text.trim()) find(text);
    wasListening.current = listening;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listening]);

  const chosen = rows.filter((r) => r.on && r.food);
  const total = chosen.reduce((s, r) => s + scale(r.food!, r.qty).kcal, 0);

  const add = () => start(async () => {
    const res = await addFoods(chosen.map(({ food: f, qty }) => ({
      day, meal, name: f!.name, brand: f!.brand, serving: f!.serving, quantity: Math.min(100, Math.max(0.01, qty)),
      kcal: f!.kcal, protein: f!.protein, carbs: f!.carbs, fat: f!.fat, source: f!.source, externalId: f!.id.includes(":") ? f!.id : undefined,
    })));
    if (res.ok) onDone(); else setError(res.error);
  });

  return (
    <div className="sheet-body">
      {supported && (
        <div className="voice">
          <motion.button className={`mic${listening ? " on" : ""}`} onClick={listen} whileTap={{ scale: 0.92 }} aria-label={listening ? "Stop listening" : "Start voice input"} aria-pressed={listening}>
            {listening && [0, 1, 2].map((i) => <motion.i key={i} className="ripple" initial={{ scale: 1, opacity: 0.5 }} animate={{ scale: 2.2, opacity: 0 }} transition={{ duration: 1.6, repeat: Infinity, delay: i * 0.5 }} />)}
            <svg width="30" height="30" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5 11a7 7 0 0 0 14 0M12 18v3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
          </motion.button>
          <p className="hint">{listening ? "Listening… say everything you ate." : "Tap the mic and say something like “two rotis, dal and a glass of milk”."}</p>
        </div>
      )}
      <form className="weigh" onSubmit={(e) => { e.preventDefault(); find(); }}>
        <label className="sr-only" htmlFor="say">What you ate</label>
        <input id="say" value={text} onChange={(e) => setText(e.target.value)} placeholder={supported ? "Or type it here" : "Type what you ate, e.g. 2 eggs and a banana"} style={{ flex: 1, width: "auto" }} />
        <button className="btn small" disabled={matching}>{matching ? "Finding" : "Find"}</button>
      </form>

      <AnimatePresence>
        {rows.length > 0 && (
          <motion.ul className="voice-list" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
            {rows.map((r, i) => (
              <li key={r.key} className={r.food ? "" : "miss"}>
                <input type="checkbox" checked={r.on} disabled={!r.food} aria-label={`Include ${r.food?.name ?? r.said}`} onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, on: e.target.checked } : x)))} />
                <div>
                  <b>{r.food ? r.food.name : `“${r.said}”`}</b>
                  <span className="hint">{r.food ? `${r.food.serving}` : "No match. Add it from search instead."}</span>
                </div>
                {r.food && (
                  <>
                    <input className="qty" inputMode="decimal" aria-label="Servings" value={r.qty} onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, qty: Number(e.target.value) || 0 } : x)))} />
                    <span className="nowrap">{scale(r.food, r.qty).kcal} kcal</span>
                  </>
                )}
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>

      <FormMessage error={error} />
      <div className="sheet-actions">
        <button className="btn" onClick={onBack}>Back</button>
        <button className="btn btn-primary" onClick={add} disabled={pending || chosen.length === 0}>
          {pending && <span className="spinner" aria-hidden="true" />}
          {chosen.length ? `Add ${chosen.length} to ${MEAL_LABEL[meal]} · ${total} kcal` : "Add"}
        </button>
      </div>
    </div>
  );
}
