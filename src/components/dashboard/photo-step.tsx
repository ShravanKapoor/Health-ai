"use client";
import { AnimatePresence, motion } from "motion/react";
import { useRef, useState, useTransition } from "react";
import Image from "next/image";
import { addFoods } from "@/app/dashboard/actions";
import { MEAL_LABEL, scale, type Meal } from "@/lib/foods/types";
import { FormMessage } from "@/components/auth/auth-shell";

type Item = { name: string; portion: string; grams: number; kcal: number; protein: number; carbs: number; fat: number; confidence: "high" | "medium" | "low" };
type Row = Item & { qty: number; on: boolean };

/** Shrinks a photo to at most 1024 px as JPEG, so uploads stay small and fast. */
async function shrink(file: File): Promise<string> {
  const bmp = await createImageBitmap(file);
  const s = Math.min(1, 1024 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * s);
  c.height = Math.round(bmp.height * s);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", 0.8);
}

export function PhotoStep({ day, meal, onBack, onDone }: { day: string; meal: Meal; onBack: () => void; onDone: () => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [img, setImg] = useState<string>();
  const [hint, setHint] = useState("");
  const [rows, setRows] = useState<Row[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();

  const analyse = async (dataUrl = img) => {
    if (!dataUrl) return;
    setBusy(true); setError(undefined); setRows([]);
    try {
      const res = await fetch("/api/ai/photo", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ image: dataUrl, hint: hint || undefined }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Something went wrong.");
      setRows((data.items as Item[]).map((i) => ({ ...i, qty: 1, on: true })));
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  };

  const pick = async (f?: File) => {
    if (!f) return;
    if (!f.type.startsWith("image/")) return setError("Choose a photo.");
    try {
      const url = await shrink(f);
      setImg(url);
      analyse(url);
    } catch { setError("Couldn't read that photo. Try another."); }
  };

  const chosen = rows.filter((r) => r.on);
  const total = chosen.reduce((s, r) => s + scale(r, r.qty).kcal, 0);
  const add = () => start(async () => {
    const r = await addFoods(chosen.map((x) => ({ day, meal, name: x.name, brand: "AI estimate", serving: x.portion.slice(0, 60), quantity: Math.max(0.01, Math.min(100, x.qty)), kcal: x.kcal, protein: x.protein, carbs: x.carbs, fat: x.fat, source: "custom" as const })));
    if (r.ok) onDone(); else setError(r.error);
  });

  return (
    <div className="sheet-body">
      <input ref={input} type="file" accept="image/*" capture="environment" hidden onChange={(e) => pick(e.target.files?.[0])} />
      {!img ? (
        <motion.button className="photo-drop" onClick={() => input.current?.click()} whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.98 }}
          onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); pick(e.dataTransfer.files?.[0]); }}>
          <CameraIcon />
          <b>Take or choose a photo of your meal</b>
          <span className="hint">AI estimates each item and its calories. You can adjust before adding.</span>
        </motion.button>
      ) : (
        <div className="photo-view">
          <Image src={img} alt="Your meal" width={1024} height={768} unoptimized />
          <AnimatePresence>{busy && <motion.div className="photo-scan" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}><motion.i animate={{ top: ["0%", "100%", "0%"] }} transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }} /><span>Analysing your meal…</span></motion.div>}</AnimatePresence>
        </div>
      )}
      {img && (
        <form className="weigh" onSubmit={(e) => { e.preventDefault(); analyse(); }}>
          <label className="sr-only" htmlFor="ph-hint">Add a hint</label>
          <input id="ph-hint" value={hint} maxLength={200} placeholder="Hint, e.g. “made with ghee, 2 rotis”" onChange={(e) => setHint(e.target.value)} style={{ flex: 1, width: "auto" }} />
          <button className="btn small" disabled={busy}>Re-check</button>
          <button type="button" className="btn small" onClick={() => input.current?.click()} disabled={busy}>New photo</button>
        </form>
      )}
      {rows.length > 0 && (
        <ul className="voice-list">
          {rows.map((r, i) => (
            <motion.li key={i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
              <input type="checkbox" checked={r.on} aria-label={`Include ${r.name}`} onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, on: e.target.checked } : x)))} />
              <div>
                <b>{r.name}</b>
                <span className="hint">{r.portion} · {r.confidence === "high" ? "confident" : r.confidence === "medium" ? "fair guess" : "rough guess"}</span>
              </div>
              <input className="qty" inputMode="decimal" aria-label="Portions" value={r.qty} onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, qty: Number(e.target.value) || 0 } : x)))} />
              <span className="nowrap">{scale(r, r.qty).kcal} kcal</span>
            </motion.li>
          ))}
        </ul>
      )}
      <FormMessage error={error} />
      <div className="sheet-actions">
        <button className="btn" onClick={onBack}>Back</button>
        <button className="btn btn-primary" onClick={add} disabled={pending || chosen.length === 0}>
          {pending && <span className="spinner" aria-hidden="true" />}
          {chosen.length ? `Add ${chosen.length} to ${MEAL_LABEL[meal]} · ${total} kcal` : "Add"}
        </button>
      </div>
      <p className="hint">Photos go to Google Gemini (free tier) to estimate nutrition, and Google may use them to improve its products. Health.AI does not store them. Avoid faces or personal details in the shot. Estimates can be off, so adjust portions if needed.</p>
    </div>
  );
}

const CameraIcon = () => <svg width="36" height="36" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1zM12 17a4 4 0 1 0 0-8a4 4 0 0 0 0 8z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /></svg>;
