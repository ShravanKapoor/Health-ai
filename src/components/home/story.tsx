"use client";
import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

const steps = [
  { t: "Snap or type your meal", d: "Take a photo, scan a barcode, or just type \"salmon, rice and broccoli\"." },
  { t: "We recognise the food", d: "Each item gets a name, a portion and its nutrients. You check it and fix anything with a tap." },
  { t: "Your day updates instantly", d: "The ring fills, macros move and your streak keeps going." },
];
const tags = [
  { name: "Salmon 150 g", kcal: 310, color: "var(--coral)" },
  { name: "Rice 1 cup", kcal: 205, color: "var(--citrus)" },
  { name: "Broccoli", kcal: 55, color: "var(--mint)" },
];

/** Scroll-driven story: pinned on large screens, plays as you scroll past on phones. */
export function Story() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    gsap.registerPlugin(ScrollTrigger);
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return; // static final state is already rendered
    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();
      mm.add({ desktop: "(min-width: 900px)", mobile: "(max-width: 899px)" }, (c) => {
        const desktop = Boolean(c.conditions?.desktop);
        const circ = 2 * Math.PI * 52;
        const tl = gsap.timeline({
          defaults: { ease: "power2.out" },
          scrollTrigger: desktop
            ? { trigger: el, start: "top top", end: "+=1600", scrub: 0.6, pin: true }
            : { trigger: el.querySelector(".story-visual"), start: "top 75%", end: "bottom 40%", scrub: 0.6 },
        });
        gsap.set(".story-step", { opacity: 0.35 });
        gsap.set(".scan", { yPercent: -10, opacity: 0 });
        gsap.set(".tag", { y: 20, opacity: 0, scale: 0.8 });
        gsap.set(".mini-ring .arc", { strokeDashoffset: circ });
        gsap.set(".mini-num", { innerText: 0 });
        tl.to(".story-step:nth-child(1)", { opacity: 1, duration: 0.3 })
          .from(".plate", { scale: 0.85, rotate: -12, duration: 0.6 }, "<")
          .to(".story-step:nth-child(1)", { opacity: 0.35, duration: 0.2 }, "+=0.2")
          .to(".story-step:nth-child(2)", { opacity: 1, duration: 0.3 }, "<")
          .to(".scan", { opacity: 1, duration: 0.1 }, "<")
          .to(".scan", { yPercent: 900, duration: 0.8, ease: "none" })
          .to(".scan", { opacity: 0, duration: 0.1 })
          .to(".tag", { y: 0, opacity: 1, scale: 1, stagger: 0.15, duration: 0.4, ease: "back.out(2)" }, "-=0.6")
          .to(".story-step:nth-child(2)", { opacity: 0.35, duration: 0.2 }, "+=0.1")
          .to(".story-step:nth-child(3)", { opacity: 1, duration: 0.3 }, "<")
          .to(".mini-ring .arc", { strokeDashoffset: circ * (1 - 570 / 2100), duration: 0.8 }, "<")
          .to(".mini-num", { innerText: 570, snap: { innerText: 10 }, duration: 0.8 }, "<");
      });
    }, el);
    return () => ctx.revert();
  }, []);

  return (
    <section id="how" ref={root} className="story">
      <div className="wrap story-grid">
        <div className="story-text">
          <h2>From plate to progress in three seconds</h2>
          <ol className="story-steps">
            {steps.map((s) => (
              <li className="story-step glass" key={s.t}><h3>{s.t}</h3><p>{s.d}</p></li>
            ))}
          </ol>
          <p className="hint">Photo and text logging use free AI and arrive in a later update; search and barcode come first.</p>
        </div>
        <div className="story-visual glass" aria-hidden="true">
          <svg className="plate" viewBox="0 0 300 300">
            <circle cx="150" cy="150" r="130" style={{ fill: "light-dark(#ffffff, #163033)" }} stroke="var(--edge)" strokeWidth="2" />
            <circle cx="150" cy="150" r="100" fill="none" stroke="var(--line)" strokeWidth="2" />
            <rect x="80" y="95" width="100" height="56" rx="24" fill="var(--coral)" transform="rotate(-14 130 123)" />
            <path d="M92 115 l60 -14 M98 132 l60 -14" stroke="rgba(255,255,255,.55)" strokeWidth="5" strokeLinecap="round" />
            <ellipse cx="190" cy="185" rx="58" ry="40" style={{ fill: "light-dark(#f4efe2, #e9e3d3)" }} />
            {[...Array(14)].map((_, i) => (
              <ellipse key={i} cx={150 + (i % 7) * 13} cy={172 + Math.floor(i / 7) * 18} rx="5" ry="2.5" fill="rgba(0,0,0,.08)" transform={`rotate(${(i * 37) % 60} ${150 + (i % 7) * 13} ${172 + Math.floor(i / 7) * 18})`} />
            ))}
            {[[95, 190], [115, 205], [105, 170], [125, 182]].map(([x, y], i) => (
              <g key={i}><rect x={x - 3} y={y} width="6" height="16" rx="3" fill="#3f8f4f" /><circle cx={x} cy={y} r="12" fill="#4caf50" /><circle cx={x - 5} cy={y - 4} r="5" fill="#6cc96f" /></g>
            ))}
          </svg>
          <div className="scan" />
          <div className="tags">
            {tags.map((t) => (
              <div className="tag glass" key={t.name}><span className="dot" style={{ background: t.color }} />{t.name}<b className="nowrap">{t.kcal} kcal</b></div>
            ))}
          </div>
          <div className="mini-ring">
            <svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="52" fill="none" stroke="var(--line)" strokeWidth="10" /><circle className="arc" cx="60" cy="60" r="52" fill="none" stroke="var(--mint)" strokeWidth="10" strokeLinecap="round" strokeDasharray={2 * Math.PI * 52} strokeDashoffset={2 * Math.PI * 52 * (1 - 570 / 2100)} transform="rotate(-90 60 60)" /></svg>
            <div><b className="mini-num">570</b><span>kcal logged</span></div>
          </div>
        </div>
      </div>
    </section>
  );
}
