"use client";
import { useOptimistic, useState, useTransition } from "react";
import { setWeeklyEmail } from "@/app/dashboard/actions";

export function WeeklyEmail({ on, email }: { on: boolean; email: string }) {
  const [value, setValue] = useOptimistic(on);
  const [error, setError] = useState<string>();
  const [, start] = useTransition();
  const toggle = () => start(async () => {
    setError(undefined);
    setValue(!value);
    const r = await setWeeklyEmail(!value);
    if (!r.ok) setError(r.error);
  });
  return (
    <section className="glass tile">
      <div className="tile-head"><h2>Weekly report email</h2></div>
      <label className="switch">
        <input type="checkbox" checked={value} onChange={toggle} />
        <i aria-hidden="true" />
        <span>Send me a summary every Monday</span>
      </label>
      <p className="hint">Goes to {email}. Calories, protein, water, weight and one tip. Unsubscribe any time.</p>
      {error && <p className="err-line" role="alert">{error}</p>}
    </section>
  );
}
