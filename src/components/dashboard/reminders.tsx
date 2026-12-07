"use client";
import { motion } from "motion/react";
import { useEffect, useState } from "react";

const KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";
type Prefs = { meals: boolean; water: boolean; weigh: boolean };
const LABEL: Record<keyof Prefs, string> = { meals: "Missed meals", water: "Water", weigh: "Morning weigh-in" };

function b64ToBytes(b64: string) {
  const s = atob((b64 + "=".repeat((4 - (b64.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(s, (c) => c.charCodeAt(0));
}

/** Turn push reminders on or off for this device, and choose which ones. */
export function Reminders() {
  const [state, setState] = useState<"loading" | "unsupported" | "off" | "on" | "denied">("loading");
  const [prefs, setPrefs] = useState<Prefs>({ meals: true, water: true, weigh: true });
  const [msg, setMsg] = useState<string>();
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    (async () => {
      if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) return setState("unsupported");
      if (Notification.permission === "denied") return setState("denied");
      const reg = await navigator.serviceWorker.getRegistration();
      const sub = await reg?.pushManager.getSubscription();
      const saved = localStorage.getItem("hai-reminder-prefs");
      if (saved) try { setPrefs(JSON.parse(saved)); } catch { /* ignore */ }
      setState(sub ? "on" : "off");
    })();
  }, []);

  const save = async (sub: PushSubscription, p: Prefs) => {
    const res = await fetch("/api/push", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...sub.toJSON(), tz: Intl.DateTimeFormat().resolvedOptions().timeZone, prefs: p }) });
    if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? "Couldn't save reminders.");
    localStorage.setItem("hai-reminder-prefs", JSON.stringify(p));
  };

  const turnOn = async () => {
    setBusy(true); setMsg(undefined);
    try {
      if (!KEY) throw new Error("Reminders aren't set up on the server yet.");
      const perm = await Notification.requestPermission();
      if (perm !== "granted") { setState(perm === "denied" ? "denied" : "off"); return; }
      const reg = (await navigator.serviceWorker.getRegistration()) ?? (await navigator.serviceWorker.register("/sw.js"));
      await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(KEY) });
      await save(sub, prefs);
      setState("on");
      setMsg("Reminders are on for this device.");
    } catch (e) { setMsg((e as Error).message); } finally { setBusy(false); }
  };

  const turnOff = async () => {
    setBusy(true);
    const reg = await navigator.serviceWorker.getRegistration();
    const sub = await reg?.pushManager.getSubscription();
    if (sub) {
      await fetch("/api/push", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ endpoint: sub.endpoint }) });
      await sub.unsubscribe();
    }
    setState("off"); setBusy(false); setMsg(undefined);
  };

  const toggle = async (k: keyof Prefs) => {
    const p = { ...prefs, [k]: !prefs[k] };
    setPrefs(p);
    const sub = await (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription();
    if (sub) save(sub, p).catch((e) => setMsg((e as Error).message));
  };

  return (
    <>
      <div className="tile-head">
        <h2>Reminders</h2>
        {state === "on" && <motion.span className="pill small-pill" initial={{ scale: 0.8 }} animate={{ scale: 1 }}>On</motion.span>}
      </div>
      {state === "unsupported" && <p className="hint">This browser can&apos;t show reminders. On iPhone, add Health.AI to your Home Screen first, then open it from there.</p>}
      {state === "denied" && <p className="hint">Notifications are blocked for this site. Allow them in your browser&apos;s site settings, then reload.</p>}
      {(state === "off" || state === "on") && (
        <>
          <div className="pref-list">
            {(Object.keys(LABEL) as (keyof Prefs)[]).map((k) => (
              <label key={k} className="switch">
                <input type="checkbox" checked={prefs[k]} onChange={() => toggle(k)} />
                <i aria-hidden="true" />
                <span>{LABEL[k]}</span>
              </label>
            ))}
          </div>
          {state === "off"
            ? <button className="btn small btn-primary" onClick={turnOn} disabled={busy}>{busy ? "Turning on" : "Turn on reminders"}</button>
            : <button className="btn small" onClick={turnOff} disabled={busy}>Turn off on this device</button>}
        </>
      )}
      {msg && <p className="hint" role="status">{msg}</p>}
    </>
  );
}
