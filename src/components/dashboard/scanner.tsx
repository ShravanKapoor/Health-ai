"use client";
import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import type { Food } from "@/lib/foods/types";

type Detector = { detect: (v: HTMLVideoElement) => Promise<{ rawValue: string }[]> };

/** Camera barcode scanner: the browser's BarcodeDetector when present, otherwise ZXing. */
export function Scanner({ onFound, onBack }: { onFound: (f: Food) => void; onBack: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [status, setStatus] = useState<string>("Starting camera…");
  const [error, setError] = useState<string>();
  const [manual, setManual] = useState("");
  const [busy, setBusy] = useState(false);
  const done = useRef(false);

  const lookup = async (code: string) => {
    if (busy) return;
    setBusy(true); setError(undefined); setStatus(`Looking up ${code}…`);
    try {
      const res = await fetch(`/api/foods/barcode?code=${encodeURIComponent(code)}`);
      const data = await res.json();
      if (res.ok && data.food) { done.current = true; onFound(data.food); return; }
      setError(data.error ?? "Not found."); done.current = false; setStatus("Point the camera at another barcode.");
    } catch {
      setError("Couldn't reach the product database."); done.current = false;
    } finally { setBusy(false); }
  };
  const lookupRef = useRef(lookup);
  useEffect(() => { lookupRef.current = lookup; });

  useEffect(() => {
    let stream: MediaStream | null = null;
    let stop = false;
    let zxingStop: (() => void) | undefined;
    (async () => {
      if (!navigator.mediaDevices?.getUserMedia) { setStatus(""); setError("This browser can't open the camera. Type the barcode number instead."); return; }
      try {
        const W = window as unknown as { BarcodeDetector?: new (o: { formats: string[] }) => Detector };
        if (W.BarcodeDetector) {
          stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
          if (stop || !video.current) return;
          video.current.srcObject = stream;
          await video.current.play();
          const det = new W.BarcodeDetector({ formats: ["ean_13", "ean_8", "upc_a", "upc_e"] });
          setStatus("Point the camera at a barcode.");
          const tick = async () => {
            if (stop) return;
            if (!done.current && video.current && video.current.readyState >= 2) {
              try {
                const [hit] = await det.detect(video.current);
                if (hit?.rawValue && !done.current) { done.current = true; navigator.vibrate?.(60); lookupRef.current(hit.rawValue); }
              } catch { /* frame not ready */ }
            }
            setTimeout(tick, 250);
          };
          tick();
        } else {
          const { BrowserMultiFormatReader } = await import("@zxing/browser");
          if (stop || !video.current) return;
          const reader = new BrowserMultiFormatReader();
          setStatus("Point the camera at a barcode.");
          const controls = await reader.decodeFromVideoDevice(undefined, video.current, (result) => {
            if (result && !done.current) { done.current = true; navigator.vibrate?.(60); lookupRef.current(result.getText()); }
          });
          zxingStop = () => controls.stop();
          if (stop) zxingStop();
        }
      } catch (e) {
        setStatus("");
        setError((e as Error).name === "NotAllowedError" ? "Camera permission was denied. Allow it in your browser, or type the barcode number." : "Couldn't start the camera. Type the barcode number instead.");
      }
    })();
    return () => { stop = true; stream?.getTracks().forEach((t) => t.stop()); zxingStop?.(); };
  }, []);

  return (
    <div className="sheet-body">
      <div className="scan-view">
        <video ref={video} muted playsInline aria-label="Camera preview" />
        <motion.i className="scan-line" animate={{ top: ["12%", "88%", "12%"] }} transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }} />
        <span className="scan-frame" aria-hidden="true" />
      </div>
      {status && <p className="hint" role="status">{status}</p>}
      {error && <p className="err-line" role="alert">{error}</p>}
      <form className="weigh" onSubmit={(e) => { e.preventDefault(); const c = manual.replace(/\D/g, ""); if (c) lookup(c); }}>
        <label className="sr-only" htmlFor="bc">Barcode number</label>
        <input id="bc" inputMode="numeric" placeholder="Or type the barcode number" value={manual} onChange={(e) => setManual(e.target.value)} style={{ flex: 1, width: "auto" }} />
        <button className="btn small" disabled={busy}>Look up</button>
      </form>
      <div className="sheet-actions"><button className="btn" onClick={onBack}>Back</button></div>
    </div>
  );
}
