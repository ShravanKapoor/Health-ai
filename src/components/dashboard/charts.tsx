"use client";
import { motion } from "motion/react";
import { useEffect, useRef, useState } from "react";

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [w, setW] = useState(640);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.max(260, Math.round(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

const shortDay = (d: string) => new Date(d + "T12:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const fmt = (v: number, dp = 0) => v.toLocaleString("en-US", { maximumFractionDigits: dp, minimumFractionDigits: dp });

/** Nice round ticks for an axis. */
function ticks(min: number, max: number, count = 4) {
  const span = max - min || 1;
  const raw = span / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? raw;
  const lo = Math.floor(min / step) * step;
  const hi = Math.ceil(max / step) * step;
  const out: number[] = [];
  for (let v = lo; v <= hi + step / 2; v += step) out.push(Math.round(v * 100) / 100);
  return out;
}

type Tip = { x: number; y: number; title: string; lines: string[] } | null;

function Tooltip({ tip, width }: { tip: Tip; width: number }) {
  if (!tip) return null;
  const left = Math.min(Math.max(tip.x, 70), width - 70);
  return (
    <div className="chart-tip" style={{ left, top: tip.y }} role="status">
      <b>{tip.title}</b>
      {tip.lines.map((l) => <span key={l}>{l}</span>)}
    </div>
  );
}

const H = 230;
const PAD = { t: 16, r: 12, b: 28, l: 44 };

/** Daily calories as bars against the target line. Bars past the target turn coral. */
export function CalorieBars({ days, target }: { days: { day: string; kcal: number; entries: number }[]; target: number }) {
  const [ref, w] = useWidth<HTMLDivElement>();
  const [tip, setTip] = useState<Tip>(null);
  const max = Math.max(target * 1.15, ...days.map((d) => d.kcal));
  const yt = ticks(0, max);
  const top = yt[yt.length - 1];
  const iw = w - PAD.l - PAD.r;
  const ih = H - PAD.t - PAD.b;
  const y = (v: number) => PAD.t + ih - (v / top) * ih;
  const slot = iw / days.length;
  const bw = Math.max(4, Math.min(28, slot - 6));
  const every = Math.ceil(days.length / Math.max(2, Math.floor(iw / 60)));

  return (
    <div className="chart" ref={ref} onMouseLeave={() => setTip(null)}>
      <svg width={w} height={H} role="img" aria-label={`Calories per day for the last ${days.length} days, target ${target} kcal`}>
        {yt.map((t) => (
          <g key={t}>
            <line x1={PAD.l} x2={w - PAD.r} y1={y(t)} y2={y(t)} className="grid" />
            <text x={PAD.l - 8} y={y(t)} className="axis" textAnchor="end" dominantBaseline="middle">{t >= 1000 ? `${t / 1000}k` : t}</text>
          </g>
        ))}
        {days.map((d, i) => {
          const x = PAD.l + slot * i + (slot - bw) / 2;
          const h = Math.max(d.kcal > 0 ? 2 : 0, (d.kcal / top) * ih);
          const over = d.kcal > target;
          return (
            <g key={d.day}>
              <motion.path
                d={barPath(x, PAD.t + ih, bw, h)}
                initial={{ opacity: 0, scaleY: 0 }} animate={{ opacity: 1, scaleY: 1 }}
                style={{ transformOrigin: `${x + bw / 2}px ${PAD.t + ih}px`, fill: over ? "var(--coral)" : "var(--mint)" }}
                transition={{ delay: i * 0.02, type: "spring", stiffness: 120, damping: 18 }}
              />
              {i % every === 0 && <text x={x + bw / 2} y={H - 8} className="axis" textAnchor="middle">{shortDay(d.day)}</text>}
              <rect
                x={PAD.l + slot * i} y={PAD.t} width={slot} height={ih} fill="transparent"
                onMouseEnter={() => setTip({ x: x + bw / 2, y: y(Math.max(d.kcal, 0)) - 8, title: shortDay(d.day), lines: d.entries ? [`${fmt(d.kcal)} kcal`, over ? `${fmt(d.kcal - target)} over target` : `${fmt(target - d.kcal)} under target`] : ["Nothing logged"] })}
              />
            </g>
          );
        })}
        <line x1={PAD.l} x2={w - PAD.r} y1={y(target)} y2={y(target)} className="ref" />
        <text x={w - PAD.r} y={y(target) - 6} className="axis ref-label" textAnchor="end">Target {fmt(target)}</text>
      </svg>
      <Tooltip tip={tip} width={w} />
    </div>
  );
}

/** Rounded top, square bottom on the baseline. */
function barPath(x: number, base: number, w: number, h: number) {
  if (h <= 0) return "";
  const r = Math.min(4, w / 2, h);
  return `M${x},${base}V${base - h + r}Q${x},${base - h} ${x + r},${base - h}H${x + w - r}Q${x + w},${base - h} ${x + w},${base - h + r}V${base}Z`;
}

/** Weight over time: a mint line, the starting weight as a reference, crosshair tooltip. */
export function WeightLine({ points, start, unit, from, to }: { points: { day: string; v: number }[]; start: number; unit: string; from: string; to: string }) {
  const [ref, w] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const t0 = Date.parse(from + "T12:00:00Z");
  const span = Math.max(1, Date.parse(to + "T12:00:00Z") - t0);
  const vals = [...points.map((p) => p.v), start];
  const pad = Math.max(1, (Math.max(...vals) - Math.min(...vals)) * 0.2);
  const yt = ticks(Math.min(...vals) - pad, Math.max(...vals) + pad);
  const lo = yt[0];
  const hi = yt[yt.length - 1];
  const iw = w - PAD.l - PAD.r;
  const ih = H - PAD.t - PAD.b;
  const x = (d: string) => PAD.l + ((Date.parse(d + "T12:00:00Z") - t0) / span) * iw;
  const y = (v: number) => PAD.t + ih - ((v - lo) / (hi - lo || 1)) * ih;
  const path = points.map((p, i) => `${i ? "L" : "M"}${x(p.day).toFixed(1)},${y(p.v).toFixed(1)}`).join("");
  const area = points.length > 1 ? `${path}L${x(points[points.length - 1].day)},${PAD.t + ih}L${x(points[0].day)},${PAD.t + ih}Z` : "";
  const xTicks = (w < 520 ? [0, 0.5, 1] : [0, 0.25, 0.5, 0.75, 1]).map((f) => new Date(t0 + span * f).toISOString().slice(0, 10));

  const onMove = (e: React.MouseEvent<SVGRectElement>) => {
    if (!points.length) return;
    const mx = e.clientX - e.currentTarget.getBoundingClientRect().left + PAD.l;
    let best = 0;
    points.forEach((p, i) => { if (Math.abs(x(p.day) - mx) < Math.abs(x(points[best].day) - mx)) best = i; });
    setHover(best);
  };
  const hp = hover !== null ? points[hover] : null;

  return (
    <div className="chart" ref={ref} onMouseLeave={() => setHover(null)}>
      <svg width={w} height={H} role="img" aria-label={`Weight from ${from} to ${to}`}>
        <defs>
          <linearGradient id="wfill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="var(--mint)" stopOpacity="0.28" />
            <stop offset="1" stopColor="var(--mint)" stopOpacity="0" />
          </linearGradient>
        </defs>
        {yt.map((t) => (
          <g key={t}>
            <line x1={PAD.l} x2={w - PAD.r} y1={y(t)} y2={y(t)} className="grid" />
            <text x={PAD.l - 8} y={y(t)} className="axis" textAnchor="end" dominantBaseline="middle">{fmt(t, Number.isInteger(t) ? 0 : 1)}</text>
          </g>
        ))}
        {xTicks.map((d, i) => <text key={d + i} x={x(d)} y={H - 8} className="axis" textAnchor={i === 0 ? "start" : i === xTicks.length - 1 ? "end" : "middle"}>{shortDay(d)}</text>)}
        <line x1={PAD.l} x2={w - PAD.r} y1={y(start)} y2={y(start)} className="ref" />
        <text x={PAD.l + 6} y={y(start) - 6} className="axis ref-label">Start {fmt(start, 1)} {unit}</text>
        {area && <motion.path d={area} fill="url(#wfill)" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }} />}
        {points.length > 1 && <motion.path d={path} fill="none" stroke="var(--mint)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.1, ease: [0.2, 0.8, 0.2, 1] }} />}
        {points.map((p) => <circle key={p.day} cx={x(p.day)} cy={y(p.v)} r={points.length > 40 ? 2 : 4} fill="var(--mint)" stroke="var(--bg)" strokeWidth="2" />)}
        {hp && (
          <g>
            <line x1={x(hp.day)} x2={x(hp.day)} y1={PAD.t} y2={PAD.t + ih} className="cross" />
            <circle cx={x(hp.day)} cy={y(hp.v)} r={6} fill="var(--mint)" stroke="var(--bg)" strokeWidth="2" />
          </g>
        )}
        <rect x={PAD.l} y={PAD.t} width={iw} height={ih} fill="transparent" onMouseMove={onMove} />
      </svg>
      {hp && <Tooltip width={w} tip={{ x: x(hp.day), y: y(hp.v) - 10, title: shortDay(hp.day), lines: [`${fmt(hp.v, 1)} ${unit}`, `${hp.v - start >= 0 ? "+" : "−"}${fmt(Math.abs(hp.v - start), 1)} ${unit} since start`] }} />}
    </div>
  );
}
