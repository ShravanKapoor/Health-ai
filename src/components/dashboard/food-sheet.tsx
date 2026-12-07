"use client";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { addFood } from "@/app/dashboard/actions";
import { BUILTIN, searchBuiltin } from "@/lib/foods/builtin";
import { MEALS, MEAL_LABEL, round1, scale, type Food, type Meal } from "@/lib/foods/types";
import { FormMessage } from "@/components/auth/auth-shell";
import { Scanner } from "./scanner";
import { VoiceStep } from "./voice-step";
import { PhotoStep } from "./photo-step";

const SOURCE_LABEL = { builtin: "Common", ifct: "IFCT India", usda: "USDA", fatsecret: "FatSecret", off: "Open Food Facts", custom: "Custom" } as const;

type Props = { open: boolean; onClose: () => void; day: string; meal: Meal; dayLabel: string };

/** Search a food, pick an amount and a meal, add it. Also lets people type a custom food. */
export function FoodSheet(props: Props) {
  return <AnimatePresence>{props.open && <SheetContent key={props.meal} {...props} />}</AnimatePresence>;
}

function SheetContent({ onClose, day, meal: initialMeal, dayLabel }: Props) {
  const [q, setQ] = useState("");
  const [online, setOnline] = useState<{ q: string; foods: Food[]; offline: string[]; fatsecret?: boolean } | null>(null);
  const [picked, setPicked] = useState<Food | null>(null);
  const [custom, setCustom] = useState(false);
  const [mode, setMode] = useState<"search" | "scan" | "voice" | "photo">("search");
  const [meal, setMeal] = useState<Meal>(initialMeal);
  const inputRef = useRef<HTMLInputElement>(null);
  const term = q.trim();
  const loading = term.length >= 2 && online?.q !== term;

  useEffect(() => {
    const t = setTimeout(() => inputRef.current?.focus(), 120);
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { clearTimeout(t); window.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [onClose]);

  // Debounced online search; the built-in list answers instantly meanwhile.
  useEffect(() => {
    if (term.length < 2) return;
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      try {
        const res = await fetch(`/api/foods?q=${encodeURIComponent(term)}`, { signal: ctrl.signal });
        const data = res.ok ? await res.json() : { foods: [], offline: ["search"] };
        setOnline({ q: term, foods: data.foods ?? [], offline: data.offline ?? [], fatsecret: !!data.fatsecret });
      } catch (e) {
        if ((e as Error).name !== "AbortError") setOnline({ q: term, foods: [], offline: ["search"] });
      }
    }, 350);
    return () => { clearTimeout(t); ctrl.abort(); };
  }, [term]);

  const [ai, setAi] = useState<{ q: string; foods: Food[]; error?: string } | null>(null);
  const [aiBusy, setAiBusy] = useState(false);
  const estimate = async () => {
    if (term.length < 2 || aiBusy) return;
    setAiBusy(true);
    try {
      const res = await fetch("/api/ai/estimate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ q: term }) });
      const data = await res.json().catch(() => ({}));
      setAi(res.ok ? { q: term, foods: data.foods ?? [] } : { q: term, foods: [], error: data.error ?? "Couldn't estimate that." });
    } catch { setAi({ q: term, foods: [], error: "Couldn't reach the AI. Check your connection." }); }
    finally { setAiBusy(false); }
  };
  const aiHere = ai?.q === term ? ai : null;

  const results = useMemo(() => {
    const local = searchBuiltin(term, 8);
    if (!online || online.q !== term || online.foods.length === 0) return local;
    return online.foods;
  }, [term, online]);

  return (
        <motion.div className="sheet-wrap" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
          <motion.div
            className="sheet glass glass-strong" role="dialog" aria-modal="true" aria-label="Add food"
            initial={{ y: 60, opacity: 0, scale: 0.97 }} animate={{ y: 0, opacity: 1, scale: 1 }} exit={{ y: 40, opacity: 0, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 260, damping: 26 }}
            onClick={(e) => e.stopPropagation()}
          >
            <header className="sheet-head">
              <div>
                <h2>{picked ? picked.name : custom ? "Custom food" : mode === "scan" ? "Scan a barcode" : mode === "voice" ? "Say what you ate" : mode === "photo" ? "Snap your meal" : "Add food"}</h2>
                <p className="hint">{MEAL_LABEL[meal]} · {dayLabel}</p>
              </div>
              <button className="icon-btn" onClick={onClose} aria-label="Close"><X /></button>
            </header>

            <AnimatePresence mode="wait" initial={false}>
              {picked ? (
                <motion.div key="amount" {...slide}>
                  <AmountStep food={picked} day={day} meal={meal} setMeal={setMeal} onBack={() => setPicked(null)} onDone={onClose} />
                </motion.div>
              ) : custom ? (
                <motion.div key="custom" {...slide}>
                  <CustomStep initialName={q} day={day} meal={meal} setMeal={setMeal} onBack={() => setCustom(false)} onDone={onClose} />
                </motion.div>
              ) : mode === "scan" ? (
                <motion.div key="scan" {...slide}>
                  <Scanner onFound={(f) => { setPicked(f); setMode("search"); }} onBack={() => setMode("search")} />
                </motion.div>
              ) : mode === "photo" ? (
                <motion.div key="photo" {...slide}>
                  <PhotoStep day={day} meal={meal} onBack={() => setMode("search")} onDone={onClose} />
                </motion.div>
              ) : mode === "voice" ? (
                <motion.div key="voice" {...slide}>
                  <VoiceStep day={day} meal={meal} onBack={() => setMode("search")} onDone={onClose} />
                </motion.div>
              ) : (
                <motion.div key="search" {...slide} className="sheet-body">
                  <div className="quick-modes">
                    <button className="btn small" onClick={() => setMode("photo")}><CamIcon /> Photo</button>
                    <button className="btn small" onClick={() => setMode("scan")}><ScanIcon /> Barcode</button>
                    <button className="btn small" onClick={() => setMode("voice")}><MicIcon /> Voice</button>
                  </div>
                  <div className="search">
                    <Search />
                    <input ref={inputRef} type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search foods, e.g. dal, banana, oats" aria-label="Search foods" autoComplete="off" />
                    {loading && <span className="spinner" aria-label="Searching" />}
                  </div>
                  {q.trim().length < 2 ? (
                    <Suggestions onPick={setPicked} />
                  ) : (
                    <ul className="results" aria-live="polite">
                      {results.map((f, i) => (
                        <motion.li key={f.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 10) * 0.025 }}>
                          <button className="result" onClick={() => setPicked(f)}>
                            <span className="r-name">{f.name}{f.brand && <small> · {f.brand}</small>}</span>
                            <span className="r-meta">{f.serving} · <span className={`src src-${f.source}`}>{SOURCE_LABEL[f.source]}</span></span>
                            <span className="r-kcal nowrap">{f.kcal} kcal</span>
                          </button>
                        </motion.li>
                      ))}
                      {aiHere?.foods.map((f, i) => (
                        <motion.li key={f.id} initial={{ opacity: 0, y: 8, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ delay: i * 0.05 }}>
                          <button className="result ai" onClick={() => setPicked(f)}>
                            <span className="r-name">{f.name}</span>
                            <span className="r-meta">{f.serving} · <span className="src src-ai">✦ AI estimate</span></span>
                            <span className="r-kcal nowrap">{f.kcal} kcal</span>
                          </button>
                        </motion.li>
                      ))}
                      {!loading && results.length === 0 && !aiHere?.foods.length && <li className="hint empty">No matches for “{term}” in the food databases.</li>}
                      {!loading && !aiHere?.foods.length && (
                        <li>
                          <motion.button className={`ai-estimate${results.length === 0 ? " strong" : ""}`} onClick={estimate} disabled={aiBusy} whileTap={{ scale: 0.98 }}>
                            {aiBusy ? <span className="spinner" aria-hidden="true" /> : <span aria-hidden="true">✦</span>}
                            {aiBusy ? "Estimating…" : results.length === 0 ? `Estimate “${term}” with AI` : `Not here? Estimate “${term}” with AI`}
                          </motion.button>
                          {aiHere?.error && <p className="err-line" role="alert">{aiHere.error}</p>}
                        </li>
                      )}
                    </ul>
                  )}
                  {online?.q === term && online.offline.length ? <p className="hint">Some sources didn&apos;t answer ({online.offline.join(", ")}). Showing what we have.</p> : null}
                  {online?.q === term && online.fatsecret && <a className="hint powered" href="https://www.fatsecret.com" target="_blank" rel="noopener noreferrer">Powered by fatsecret</a>}
                  <button className="btn ghost-add" onClick={() => setCustom(true)}>+ Add a custom food</button>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </motion.div>
  );
}

const slide = { initial: { opacity: 0, x: 24 }, animate: { opacity: 1, x: 0 }, exit: { opacity: 0, x: -24 }, transition: { duration: 0.18 } };

function Suggestions({ onPick }: { onPick: (f: Food) => void }) {
  const picks = useMemo(() => ["Banana", "Egg, boiled", "Roti / chapati", "White rice, cooked", "Dal (tadka)", "Chicken breast, grilled", "Oats, cooked with milk", "Milk, toned"]
    .flatMap((n) => BUILTIN.filter((f) => f.name === n).map(({ tokens: _t, ...f }) => { void _t; return f as Food; })), []);
  return (
    <div className="suggest">
      <p className="hint">Quick picks</p>
      <div className="chips">
        {picks.map((f) => <button key={f.id} className="chip" onClick={() => onPick(f)}>{f.name.split(",")[0]} <small>{f.kcal}</small></button>)}
      </div>
    </div>
  );
}

function MealPicker({ meal, setMeal }: { meal: Meal; setMeal: (m: Meal) => void }) {
  return (
    <div className="seg" role="radiogroup" aria-label="Meal">
      {MEALS.map((m) => (
        <button key={m} role="radio" aria-checked={meal === m} className="seg-btn" onClick={() => setMeal(m)}>
          {meal === m && <motion.span layoutId="meal-seg" className="seg-pill" transition={{ type: "spring", stiffness: 400, damping: 32 }} />}
          <span>{MEAL_LABEL[m]}</span>
        </button>
      ))}
    </div>
  );
}

function MacroPreview({ kcal, protein, carbs, fat }: { kcal: number; protein: number; carbs: number; fat: number }) {
  return (
    <div className="preview">
      <motion.strong key={kcal} initial={{ scale: 0.9, opacity: 0.4 }} animate={{ scale: 1, opacity: 1 }} className="nowrap">{kcal} kcal</motion.strong>
      <span><i style={{ background: "var(--coral)" }} />Protein <b className="nowrap">{protein} g</b></span>
      <span><i style={{ background: "var(--citrus)" }} />Carbs <b className="nowrap">{carbs} g</b></span>
      <span><i style={{ background: "var(--sky)" }} />Fat <b className="nowrap">{fat} g</b></span>
    </div>
  );
}

type StepProps = { day: string; meal: Meal; setMeal: (m: Meal) => void; onBack: () => void; onDone: () => void };

function AmountStep({ food, day, meal, setMeal, onBack, onDone }: StepProps & { food: Food }) {
  const byGrams = food.serving === "100 g";
  const [mode, setMode] = useState<"serving" | "grams">(byGrams ? "grams" : "serving");
  const [amount, setAmount] = useState(byGrams ? "100" : "1");
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();

  const value = Number(amount.replace(",", "."));
  const qty = !Number.isFinite(value) || value <= 0 ? 0 : mode === "grams" && food.grams ? value / food.grams : value;
  const totals = scale(food, qty);
  const step = mode === "grams" ? 10 : 0.5;
  const bump = (d: number) => setAmount(String(Math.max(0, round1((Number(amount) || 0) + d))));

  const submit = () => start(async () => {
    setError(undefined);
    if (qty <= 0) return setError("Enter an amount above 0.");
    const r = await addFood({
      day, meal, name: food.name, brand: food.brand, serving: food.serving, quantity: Math.min(100, Math.round(qty * 100) / 100),
      kcal: food.kcal, protein: food.protein, carbs: food.carbs, fat: food.fat, source: food.source, externalId: food.id.includes(":") ? food.id : undefined,
    });
    if (r.ok) onDone(); else setError(r.error);
  });

  return (
    <div className="sheet-body">
      <p className="hint">{food.brand ? `${food.brand} · ` : ""}{food.serving} = {food.kcal} kcal</p>
      {food.grams && !byGrams ? (
        <div className="seg small" role="radiogroup" aria-label="Measure by">
          {(["serving", "grams"] as const).map((m) => (
            <button key={m} role="radio" aria-checked={mode === m} className="seg-btn" onClick={() => { setMode(m); setAmount(m === "grams" ? String(food.grams) : "1"); }}>
              {mode === m && <motion.span layoutId="mode-seg" className="seg-pill" />}<span>{m === "serving" ? "Servings" : "Grams"}</span>
            </button>
          ))}
        </div>
      ) : null}
      <div className="stepper">
        <button className="icon-btn" onClick={() => bump(-step)} aria-label="Less">−</button>
        <label className="field">
          <span className="sr-only">{mode === "grams" ? "Grams" : "Servings"}</span>
          <input inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} onKeyDown={(e) => e.key === "Enter" && submit()} />
        </label>
        <span className="unit">{mode === "grams" ? "g" : qty === 1 ? "serving" : "servings"}</span>
        <button className="icon-btn" onClick={() => bump(step)} aria-label="More">+</button>
      </div>
      <MacroPreview {...totals} />
      <MealPicker meal={meal} setMeal={setMeal} />
      <FormMessage error={error} />
      <div className="sheet-actions">
        <button className="btn" onClick={onBack}>Back</button>
        <motion.button className="btn btn-primary" onClick={submit} disabled={pending} whileTap={{ scale: 0.97 }}>
          {pending && <span className="spinner" aria-hidden="true" />}{pending ? "Adding" : `Add to ${MEAL_LABEL[meal]}`}
        </motion.button>
      </div>
    </div>
  );
}

function CustomStep({ initialName, day, meal, setMeal, onBack, onDone }: StepProps & { initialName: string }) {
  const [f, setF] = useState({ name: initialName.trim(), kcal: "", protein: "", carbs: "", fat: "" });
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();
  const num = (s: string) => (s.trim() === "" ? 0 : Number(s.replace(",", ".")));
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });

  const submit = () => start(async () => {
    setError(undefined);
    const vals = { kcal: num(f.kcal), protein: num(f.protein), carbs: num(f.carbs), fat: num(f.fat) };
    if (!f.name.trim()) return setError("Give the food a name.");
    if (Object.values(vals).some((v) => !Number.isFinite(v) || v < 0)) return setError("Use positive numbers only.");
    if (vals.kcal <= 0) return setError("Enter the calories.");
    const r = await addFood({ day, meal, name: f.name, serving: "1 serving", quantity: 1, ...vals, source: "custom" });
    if (r.ok) onDone(); else setError(r.error);
  });

  return (
    <div className="sheet-body">
      <div className="field"><label htmlFor="cf-name">Name</label><input id="cf-name" value={f.name} onChange={set("name")} maxLength={120} autoFocus /></div>
      <div className="custom-grid">
        {([["kcal", "Calories (kcal)"], ["protein", "Protein (g)"], ["carbs", "Carbs (g)"], ["fat", "Fat (g)"]] as const).map(([k, l]) => (
          <div className="field" key={k}><label htmlFor={`cf-${k}`}>{l}</label><input id={`cf-${k}`} inputMode="decimal" value={f[k]} onChange={set(k)} placeholder="0" /></div>
        ))}
      </div>
      <MealPicker meal={meal} setMeal={setMeal} />
      <FormMessage error={error} />
      <div className="sheet-actions">
        <button className="btn" onClick={onBack}>Back</button>
        <button className="btn btn-primary" onClick={submit} disabled={pending}>{pending && <span className="spinner" aria-hidden="true" />}{pending ? "Adding" : "Add food"}</button>
      </div>
    </div>
  );
}

const ScanIcon = () => <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M8 8v8M11 8v8M14 8v8M17 8v8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>;
const CamIcon = () => <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1zM12 17a4 4 0 1 0 0-8a4 4 0 0 0 0 8z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" /></svg>;
const MicIcon = () => <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5 11a7 7 0 0 0 14 0M12 18v3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>;
const X = () => <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>;
const Search = () => <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M11 4a7 7 0 1 0 0 14a7 7 0 1 0 0-14M20 20l-4-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>;
