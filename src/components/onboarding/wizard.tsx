"use client";
import { AnimatePresence, motion } from "motion/react";
import { useActionState, useMemo, useState } from "react";
import { saveOnboarding, type OnboardingState } from "@/app/onboarding/actions";
import { ACTIVITY, GOALS, cmToFtIn, ftInToCm, kgToLb, lbToKg, onboardingSchema, targets, type Activity, type Goal, type Sex } from "@/lib/nutrition";
import { CalorieRing } from "@/components/calorie-ring";
import { FormMessage, SubmitButton } from "@/components/auth/auth-shell";

type Units = "metric" | "imperial";
type Data = { displayName: string; units: Units; sex: Sex | ""; age: string; heightCm: number; weightKg: number; activity: Activity | ""; goal: Goal | "" };

const STEPS = ["Name", "About you", "Body", "Activity", "Goal", "Your plan"];

export function Wizard({ initialName, initialUnits }: { initialName: string; initialUnits: Units }) {
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  const [err, setErr] = useState<string>();
  const [d, setD] = useState<Data>({ displayName: initialName, units: initialUnits, sex: "", age: "", heightCm: 170, weightKg: 70, activity: "", goal: "" });
  const [state, action, pending] = useActionState<OnboardingState, FormData>(saveOnboarding, {});
  const set = <K extends keyof Data>(k: K, v: Data[K]) => { setD((x) => ({ ...x, [k]: v })); setErr(undefined); };

  const plan = useMemo(() => {
    const r = onboardingSchema.safeParse(d);
    return r.success ? targets(r.data) : null;
  }, [d]);

  function check(): string | undefined {
    if (step === 0 && !d.displayName.trim()) return "Tell us what to call you";
    if (step === 1) {
      if (!d.sex) return "Pick one option";
      const age = Number(d.age);
      if (!Number.isInteger(age) || age < 16 || age > 100) return "Enter an age between 16 and 100";
    }
    if (step === 2) {
      if (d.heightCm < 120 || d.heightCm > 230) return "Check your height";
      if (d.weightKg < 35 || d.weightKg > 300) return "Check your weight";
    }
    if (step === 3 && !d.activity) return "Pick the closest match";
    if (step === 4 && !d.goal) return "Pick a goal";
  }
  const go = (delta: number) => {
    if (delta > 0) { const e = check(); if (e) { setErr(e); return; } }
    setDir(delta); setStep((s) => Math.min(STEPS.length - 1, Math.max(0, s + delta)));
  };

  const ft = cmToFtIn(d.heightCm);

  return (
    <section className="wizard glass glass-strong" aria-label="Set up your targets">
      <div className="steps-bar" aria-hidden="true">
        {STEPS.map((s, i) => <motion.i key={s} animate={{ background: i <= step ? "var(--mint)" : "var(--line)" }} />)}
      </div>
      <p className="hint step-count">Step {step + 1} of {STEPS.length}: {STEPS[step]}</p>

      <form action={action} onSubmit={(e) => { if (step < STEPS.length - 1) { e.preventDefault(); go(1); } }} onKeyDown={(e) => { if (e.key === "Enter" && step < STEPS.length - 1 && (e.target as HTMLElement).tagName === "INPUT") { e.preventDefault(); go(1); } }}>
        {Object.entries({ ...d, heightCm: d.heightCm.toFixed(1), weightKg: d.weightKg.toFixed(1) }).map(([k, v]) => <input key={k} type="hidden" name={k} value={String(v)} />)}

        <div className="step-stage">
          <AnimatePresence mode="wait" custom={dir} initial={false}>
            <motion.div key={step} className="step" custom={dir}
              variants={{ enter: (x: number) => ({ x: x * 60, opacity: 0 }), center: { x: 0, opacity: 1 }, exit: (x: number) => ({ x: x * -60, opacity: 0 }) }}
              initial="enter" animate="center" exit="exit" transition={{ type: "spring", stiffness: 260, damping: 26 }}>
              {step === 0 && (
                <>
                  <h1>Hi! What should we call you?</h1>
                  <div className="field"><label htmlFor="displayName">First name</label><input id="displayName" value={d.displayName} maxLength={60} autoFocus autoComplete="given-name" onChange={(e) => set("displayName", e.target.value)} /></div>
                  <div className="field">
                    <span className="label">Units</span>
                    <div className="seg" role="radiogroup" aria-label="Units">
                      {(["metric", "imperial"] as const).map((u) => (
                        <button type="button" key={u} role="radio" aria-checked={d.units === u} className="choice seg-btn" onClick={() => set("units", u)}>
                          <b>{u === "metric" ? "Metric" : "Imperial"}</b><span>{u === "metric" ? "kg, cm" : "lb, ft"}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}
              {step === 1 && (
                <>
                  <h1>A little about you, {d.displayName.trim() || "friend"}</h1>
                  <p className="hint">Used only to estimate how much energy your body burns.</p>
                  <div className="choices three" role="radiogroup" aria-label="Sex">
                    {([["female", "Female"], ["male", "Male"], ["other", "Prefer not to say"]] as const).map(([v, l]) => (
                      <button type="button" key={v} role="radio" aria-checked={d.sex === v} className="choice" onClick={() => set("sex", v)}><b>{l}</b></button>
                    ))}
                  </div>
                  <div className="field short"><label htmlFor="age">Age</label><input id="age" inputMode="numeric" value={d.age} onChange={(e) => set("age", e.target.value.replace(/\D/g, "").slice(0, 3))} /></div>
                </>
              )}
              {step === 2 && (
                <>
                  <h1>Your height and weight</h1>
                  {d.units === "metric" ? (
                    <div className="pair">
                      <div className="field"><label htmlFor="h">Height (cm)</label><input id="h" type="number" inputMode="decimal" value={Math.round(d.heightCm)} onChange={(e) => set("heightCm", Number(e.target.value))} /></div>
                      <div className="field"><label htmlFor="w">Weight (kg)</label><input id="w" type="number" inputMode="decimal" step="0.1" value={Math.round(d.weightKg * 10) / 10} onChange={(e) => set("weightKg", Number(e.target.value))} /></div>
                    </div>
                  ) : (
                    <div className="pair">
                      <div className="field"><label htmlFor="hft">Height (ft)</label><input id="hft" type="number" inputMode="numeric" value={ft.ft} onChange={(e) => set("heightCm", ftInToCm(Number(e.target.value), ft.inch))} /></div>
                      <div className="field"><label htmlFor="hin">(in)</label><input id="hin" type="number" inputMode="numeric" value={ft.inch} onChange={(e) => set("heightCm", ftInToCm(ft.ft, Number(e.target.value)))} /></div>
                      <div className="field"><label htmlFor="wlb">Weight (lb)</label><input id="wlb" type="number" inputMode="decimal" value={Math.round(kgToLb(d.weightKg))} onChange={(e) => set("weightKg", lbToKg(Number(e.target.value)))} /></div>
                    </div>
                  )}
                  <label className="slider">
                    <span className="hint">Drag to adjust weight</span>
                    <input type="range" min={35} max={200} step={0.5} value={d.weightKg} onChange={(e) => set("weightKg", Number(e.target.value))} aria-label="Weight" />
                  </label>
                </>
              )}
              {step === 3 && (
                <>
                  <h1>How active is a normal week?</h1>
                  <div className="choices" role="radiogroup" aria-label="Activity level">
                    {(Object.entries(ACTIVITY) as [Activity, (typeof ACTIVITY)[Activity]][]).map(([k, a]) => (
                      <button type="button" key={k} role="radio" aria-checked={d.activity === k} className="choice" onClick={() => set("activity", k)}><b>{a.label}</b><span>{a.hint}</span></button>
                    ))}
                  </div>
                </>
              )}
              {step === 4 && (
                <>
                  <h1>What&apos;s your goal?</h1>
                  <div className="choices" role="radiogroup" aria-label="Goal">
                    {(Object.entries(GOALS) as [Goal, (typeof GOALS)[Goal]][]).map(([k, g]) => (
                      <button type="button" key={k} role="radio" aria-checked={d.goal === k} className="choice" onClick={() => set("goal", k)}><b>{g.label}</b><span>{g.hint}</span></button>
                    ))}
                  </div>
                </>
              )}
              {step === 5 && plan && (
                <>
                  <h1>Your daily plan is ready</h1>
                  <div className="plan">
                    <CalorieRing eaten={0} target={plan.kcal} size={200} label="kcal a day" />
                    <ul className="plan-list">
                      <PlanRow color="var(--coral)" name="Protein" value={`${plan.protein} g`} delay={0.1} />
                      <PlanRow color="var(--citrus)" name="Carbs" value={`${plan.carbs} g`} delay={0.2} />
                      <PlanRow color="var(--sky)" name="Fat" value={`${plan.fat} g`} delay={0.3} />
                      <PlanRow color="var(--sky)" name="Water" value={`${(plan.waterMl / 1000).toFixed(1)} L`} delay={0.4} />
                    </ul>
                  </div>
                  <p className="hint">Your body burns about <b className="nowrap">{plan.tdee.toLocaleString("en-US")} kcal</b> a day. You can change these targets any time. This is general guidance, not medical advice.</p>
                </>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        <FormMessage error={err ?? state.error} />
        <div className="wiz-nav">
          {step > 0 && <button type="button" className="btn" onClick={() => go(-1)}>Back</button>}
          {step < STEPS.length - 1
            ? <button type="submit" className="btn btn-primary">Continue</button>
            : <SubmitButton pending={pending}>Start tracking</SubmitButton>}
        </div>
      </form>
    </section>
  );
}

function PlanRow({ color, name, value, delay }: { color: string; name: string; value: string; delay: number }) {
  return (
    <motion.li initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay, type: "spring", stiffness: 200, damping: 20 }}>
      <span className="dot" style={{ background: color }} />{name}<b className="nowrap">{value}</b>
    </motion.li>
  );
}
