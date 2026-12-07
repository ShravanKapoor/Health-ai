"use client";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import Image from "next/image";

type BIP = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

/** Registers the service worker and offers "Install app" when the browser allows it. */
export function Pwa() {
  const [prompt, setPrompt] = useState<BIP | null>(null);
  const [hidden, setHidden] = useState(true);

  useEffect(() => {
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {});
    }
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setPrompt(e as BIP);
      setHidden(localStorage.getItem("hai-install-dismissed") === "1");
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    return () => window.removeEventListener("beforeinstallprompt", onPrompt);
  }, []);

  const install = async () => {
    if (!prompt) return;
    await prompt.prompt();
    await prompt.userChoice;
    setPrompt(null);
  };

  return (
    <AnimatePresence>
      {prompt && !hidden && (
        <motion.div className="install glass glass-strong" role="dialog" aria-label="Install Health.AI" initial={{ y: 80, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 80, opacity: 0 }}>
          <Image src="/icons/icon-192.png" alt="" width={40} height={40} />
          <div><b>Install Health.AI</b><span className="hint">Opens like an app, with reminders.</span></div>
          <button className="btn small btn-primary" onClick={install}>Install</button>
          <button className="icon-btn" aria-label="Not now" onClick={() => { localStorage.setItem("hai-install-dismissed", "1"); setHidden(true); }}>×</button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** On the offline page: go back to the app as soon as the connection returns. */
export function BackOnline() {
  useEffect(() => {
    const go = () => location.replace("/dashboard");
    addEventListener("online", go);
    return () => removeEventListener("online", go);
  }, []);
  return null;
}
