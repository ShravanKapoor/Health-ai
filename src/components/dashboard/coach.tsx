"use client";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";

type Msg = { role: "user" | "model"; text: string };
const STARTERS = ["What should I eat for dinner to hit my protein?", "How am I doing this week?", "Give me a high-protein vegetarian snack", "Why isn't my weight moving?"];
const KEY = "hai-coach";

/** Floating AI coach. The chat stays in this browser tab only (sessionStorage). */
export function Coach() {
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>(() => {
    if (typeof window === "undefined") return [];
    try { return JSON.parse(sessionStorage.getItem(KEY) ?? "[]"); } catch { return []; }
  });
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const list = useRef<HTMLDivElement>(null);

  useEffect(() => {
    sessionStorage.setItem(KEY, JSON.stringify(msgs.slice(-30)));
    list.current?.scrollTo({ top: list.current.scrollHeight, behavior: "smooth" });
  }, [msgs, busy]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [open]);

  const send = async (q = text) => {
    const t = q.trim();
    if (!t || busy) return;
    const next = [...msgs, { role: "user" as const, text: t.slice(0, 1500) }];
    setMsgs(next); setText(""); setBusy(true); setError(undefined);
    try {
      const res = await fetch("/api/ai/coach", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ messages: next.slice(-12) }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Coach is unavailable.");
      setMsgs([...next, { role: "model", text: data.reply }]);
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  };

  return (
    <>
      <motion.button className="coach-fab" onClick={() => setOpen(!open)} aria-expanded={open} aria-label={open ? "Close coach" : "Ask the AI coach"} whileHover={{ scale: 1.06 }} whileTap={{ scale: 0.94 }}>
        <motion.span animate={{ rotate: open ? 90 : 0 }}>{open ? "×" : "✦"}</motion.span>
      </motion.button>
      <AnimatePresence>
        {open && (
          <motion.section className="coach glass glass-strong" role="dialog" aria-label="AI coach" initial={{ opacity: 0, y: 30, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 20, scale: 0.96 }} transition={{ type: "spring", stiffness: 260, damping: 24 }}>
            <header>
              <div><h2>Coach</h2><p className="hint">Knows your targets and today&apos;s log.</p></div>
              <div className="coach-head-actions">
                <Link className="link" href="/dashboard/plan" onClick={() => setOpen(false)}>Meal plan →</Link>
                {msgs.length > 0 && <button className="btn small ghost" onClick={() => setMsgs([])}>Clear</button>}
              </div>
            </header>
            <div className="coach-list" ref={list} aria-live="polite">
              {msgs.length === 0 && (
                <div className="starters">
                  {STARTERS.map((s) => <button key={s} className="chip" onClick={() => send(s)}>{s}</button>)}
                </div>
              )}
              {msgs.map((m, i) => (
                <motion.p key={i} className={`bubble ${m.role}`} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>{m.text}</motion.p>
              ))}
              {busy && <p className="bubble model typing" aria-label="Coach is typing"><i /><i /><i /></p>}
              {error && <p className="err-line" role="alert">{error}</p>}
            </div>
            <form className="coach-input" onSubmit={(e) => { e.preventDefault(); send(); }}>
              <label className="sr-only" htmlFor="coach-q">Ask the coach</label>
              <input id="coach-q" value={text} onChange={(e) => setText(e.target.value)} placeholder="Ask anything about food or habits" maxLength={1500} autoComplete="off" />
              <button className="btn small btn-primary" disabled={busy || !text.trim()}>Send</button>
            </form>
            <p className="hint fine">General guidance, not medical advice. Messages go to Google Gemini (free tier), which may use them to improve its products, so avoid personal details.</p>
          </motion.section>
        )}
      </AnimatePresence>
    </>
  );
}
