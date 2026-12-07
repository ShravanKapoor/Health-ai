"use client";
import { motion } from "motion/react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AnimatedNumber } from "@/components/animated-number";
import { addDays } from "@/lib/day";

type Props = { today: string; available: boolean; ready: boolean; connected: boolean; lastSync: string | null; days: { day: string; steps: number | null; active_kcal: number | null }[] };
const MSG: Record<string, string> = {
  connected: "Google Health connected. Your steps are syncing.",
  cancelled: "Connection cancelled.",
  error: "Couldn't connect to Google Health. Try again.",
  setup: "Wearables need supabase/migrations/0008_wearables.sql. Run it, then connect again.",
  "not-configured": "Wearable sync isn't set up on the server yet.",
};

export function ActivityCard({ today, available, ready, connected, lastSync, days }: Props) {
  const router = useRouter();
  const params = useSearchParams();
  const note = params.get("wearable");
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string>();
  const tried = useRef(false);

  const sync = async () => {
    setSyncing(true); setError(undefined);
    const res = await fetch("/api/wearables/google/sync", { method: "POST" }).catch(() => null);
    if (!res?.ok) setError("Sync failed. Try again later.");
    setSyncing(false);
    router.refresh();
  };
  useEffect(() => {
    if (!connected || tried.current) return;
    if (lastSync && Date.now() - Date.parse(lastSync) < 60 * 60 * 1000) return;
    const id = setTimeout(() => { tried.current = true; sync(); }, 0);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [connected, lastSync]);

  const disconnect = async () => {
    await fetch("/api/wearables/google/disconnect", { method: "POST" });
    router.refresh();
  };

  const byDay = new Map(days.map((d) => [d.day, d]));
  const week = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6)).map((d) => ({ day: d, steps: byDay.get(d)?.steps ?? 0 }));
  const max = Math.max(10000, ...week.map((w) => w.steps));
  const t = byDay.get(today);

  return (
    <>
      <div className="tile-head">
        <h2>Activity</h2>
        {connected && <button className="link as-btn" onClick={sync} disabled={syncing}>{syncing ? "Syncing…" : "Sync"}</button>}
      </div>
      {note && MSG[note] && <p className={note === "connected" ? "hint" : "err-line"} role="status">{MSG[note]}</p>}
      {connected ? (
        <>
          <p className="big-num nowrap"><AnimatedNumber value={t?.steps ?? 0} /> <small>steps</small></p>
          <p className="hint">{t?.active_kcal != null ? <><b style={{ color: "var(--ink)" }}>{t.active_kcal.toLocaleString("en-US")}</b> active kcal burned today</> : "Active calories appear after your watch syncs."}</p>
          <div className="mini-bars" role="img" aria-label="Steps over the last 7 days">
            {week.map((w, i) => (
              <motion.i key={w.day} title={`${w.day}: ${w.steps.toLocaleString("en-US")} steps`} initial={{ height: 0 }} animate={{ height: `${Math.max(3, (w.steps / max) * 100)}%` }} transition={{ delay: i * 0.04, type: "spring", stiffness: 120, damping: 16 }} className={w.steps >= 10000 ? "hit" : ""} />
            ))}
          </div>
          {error && <p className="err-line" role="alert">{error}</p>}
          <button className="link as-btn muted" onClick={disconnect}>Disconnect Google Health</button>
        </>
      ) : !ready ? (
        <p className="hint">Wearables need <code>0008_wearables.sql</code> run in Supabase.</p>
      ) : available ? (
        <>
          <p className="hint">Bring in steps and calories burned from your Fitbit, Pixel Watch or phone through Google Health. Read-only, and you can disconnect any time.</p>
          <a className="btn small btn-primary" href="/api/wearables/google/start">Connect Google Health</a>
        </>
      ) : (
        <p className="hint">Wearable sync is coming soon. Your watch data will show up here.</p>
      )}
    </>
  );
}
