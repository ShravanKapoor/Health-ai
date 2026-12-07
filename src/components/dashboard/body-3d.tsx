"use client";
import { motion } from "motion/react";
import { useEffect, useRef, useState } from "react";

type Props = { heightCm: number; startKg: number; nowKg: number; unit: "kg" | "lb"; compact?: boolean };
type Mode = "start" | "now" | "healthy";
const toUnit = (kg: number, unit: "kg" | "lb") => (unit === "lb" ? kg * 2.2046226218 : kg);

/** A glassy 3D body whose build follows BMI. Drag to spin; switch between start, now and a healthy BMI. */
export function Body3D({ heightCm, startKg, nowKg, unit, compact }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const target = useRef(1);
  const [mode, setMode] = useState<Mode>("now");
  const [failed, setFailed] = useState(false);
  const h = Math.max(1.2, Math.min(2.2, heightCm / 100));
  const healthyKg = Math.round(22 * h * h * 10) / 10;
  const kg = mode === "start" ? startKg : mode === "now" ? nowKg : healthyKg;
  const bmi = kg / (h * h);

  useEffect(() => { target.current = Math.max(0.75, Math.min(1.75, bmi / 22)); }, [bmi]);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let disposed = false;
    let cleanup = () => {};
    const start = async () => {
      let THREE: typeof import("three");
      try { THREE = await import("three"); } catch { setFailed(true); return; }
      if (disposed) return;
      let renderer: import("three").WebGLRenderer;
      try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" }); } catch { setFailed(true); return; }
      renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
      el.appendChild(renderer.domElement);
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
      camera.position.set(0, 1.0, 4.5);
      camera.lookAt(0, 0.98, 0);

      const css = getComputedStyle(el);
      const mint = new THREE.Color(css.getPropertyValue("--mint").trim() || "#2fe6a8");
      const sky = new THREE.Color(css.getPropertyValue("--sky").trim() || "#4cc9ff");
      scene.add(new THREE.AmbientLight(0xffffff, 0.7));
      const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(2, 4, 3); scene.add(key);
      const rim = new THREE.PointLight(sky, 6, 10); rim.position.set(-2, 2, -2); scene.add(rim);

      const mat = new THREE.MeshPhysicalMaterial({ color: mint, roughness: 0.18, metalness: 0.05, transmission: 0.55, thickness: 0.6, clearcoat: 1, transparent: true, opacity: 0.92, emissive: mint, emissiveIntensity: 0.12 });
      const wire = new THREE.MeshBasicMaterial({ color: mint, wireframe: true, transparent: true, opacity: 0.12 });
      const body = new THREE.Group();
      scene.add(body);

      // Parts: [name, radius, length, x, y, z, rotZ, widens with BMI?]
      type Part = { mesh: import("three").Mesh; wf: import("three").Mesh; r: number; grow: number };
      const parts: Part[] = [];
      const capsule = (r: number, len: number, x: number, y: number, rotZ = 0, grow = 1) => {
        const g = new THREE.CapsuleGeometry(r, len, 8, 20);
        const m = new THREE.Mesh(g, mat); m.position.set(x, y, 0); m.rotation.z = rotZ;
        const w = new THREE.Mesh(g, wire); m.add(w);
        body.add(m); parts.push({ mesh: m, wf: w, r, grow });
        return m;
      };
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 32, 24), mat); head.position.y = 1.78; body.add(head);
      capsule(0.07, 0.08, 0, 1.6, 0, 0.6); // neck
      const torso = capsule(0.26, 0.42, 0, 1.22, 0, 1.6); // chest + belly
      const hips = capsule(0.24, 0.12, 0, 0.88, Math.PI / 2, 1.4);
      capsule(0.072, 0.56, -0.43, 1.15, 0.1, 1.1); capsule(0.072, 0.56, 0.43, 1.15, -0.1, 1.1); // arms
      capsule(0.11, 0.62, -0.13, 0.42, 0.03, 1.3); capsule(0.11, 0.62, 0.13, 0.42, -0.03, 1.3); // legs

      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.012, 8, 96), new THREE.MeshBasicMaterial({ color: mint, transparent: true, opacity: 0.6 }));
      ring.rotation.x = Math.PI / 2; ring.position.y = -0.02; scene.add(ring);
      const disc = new THREE.Mesh(new THREE.CircleGeometry(0.62, 64), new THREE.MeshBasicMaterial({ color: mint, transparent: true, opacity: 0.08 }));
      disc.rotation.x = -Math.PI / 2; disc.position.y = -0.03; scene.add(disc);

      body.scale.setScalar(h / 1.75);

      let width = 1;
      let rotY = 0.4, vel = 0.004, dragging = false, lastX = 0;
      const down = (e: PointerEvent) => { dragging = true; lastX = e.clientX; el.setPointerCapture(e.pointerId); };
      const move = (e: PointerEvent) => { if (!dragging) return; const dx = e.clientX - lastX; lastX = e.clientX; rotY += dx * 0.01; vel = dx * 0.0008; };
      const up = () => { dragging = false; };
      el.addEventListener("pointerdown", down); el.addEventListener("pointermove", move); el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up);

      const resize = () => {
        const { width: w, height: ht } = el.getBoundingClientRect();
        renderer.setSize(w, ht, false);
        camera.aspect = w / Math.max(1, ht);
        camera.updateProjectionMatrix();
      };
      const ro = new ResizeObserver(resize); ro.observe(el); resize();

      const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
      let visible = true;
      const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; }); io.observe(el);
      let raf = 0, t = 0;
      const tick = () => {
        raf = requestAnimationFrame(tick);
        if (!visible) return;
        t += 0.016;
        width += (target.current - width) * 0.08;
        for (const p of parts) {
          const s = 1 + (width - 1) * p.grow;
          p.mesh.scale.set(s, 1, s);
        }
        torso.scale.z = 1 + (width - 1) * 1.9; // belly forward
        hips.scale.set(1, 1 + (width - 1) * 1.2, 1 + (width - 1) * 1.4);
        if (!dragging && !reduce) { vel += (0.004 - vel) * 0.02; rotY += vel; }
        body.rotation.y = rotY;
        body.position.y = reduce ? 0 : Math.sin(t * 1.4) * 0.015;
        ring.scale.setScalar(1 + Math.sin(t * 2) * 0.03);
        renderer.render(scene, camera);
      };
      tick();

      cleanup = () => {
        cancelAnimationFrame(raf); ro.disconnect(); io.disconnect();
        el.removeEventListener("pointerdown", down); el.removeEventListener("pointermove", move); el.removeEventListener("pointerup", up); el.removeEventListener("pointercancel", up);
        scene.traverse((o) => { const m = o as import("three").Mesh; m.geometry?.dispose(); });
        mat.dispose(); wire.dispose(); renderer.dispose(); renderer.domElement.remove();
      };
    };
    start();
    return () => { disposed = true; cleanup(); };
  }, [h]);

  const label = (m: Mode) => (m === "start" ? "Start" : m === "now" ? "Now" : "BMI 22");
  const band = bmi < 18.5 ? "Underweight range" : bmi < 25 ? "Healthy range" : bmi < 30 ? "Overweight range" : "Obese range";

  return (
    <div className={`body3d${compact ? " compact" : ""}`}>
      <div className="body-stage" ref={host} role="img" aria-label={`3D body at ${toUnit(kg, unit).toFixed(1)} ${unit}, BMI ${bmi.toFixed(1)}`}>
        {failed && <p className="hint">3D isn&apos;t available in this browser.</p>}
      </div>
      <div className="body-info">
        <div className="seg small" role="radiogroup" aria-label="Show body at">
          {(["start", "now", "healthy"] as Mode[]).map((m) => (
            <button key={m} role="radio" aria-checked={mode === m} className="seg-btn" onClick={() => setMode(m)}>
              {mode === m && <motion.span layoutId={`body-seg${compact ? "-c" : ""}`} className="seg-pill" />}<span>{label(m)}</span>
            </button>
          ))}
        </div>
        <p className="big-num nowrap">{toUnit(kg, unit).toFixed(1)} <small>{unit}</small></p>
        <p className="hint">BMI <b style={{ color: "var(--ink)" }}>{bmi.toFixed(1)}</b> · {band}</p>
        {!compact && <p className="hint">BMI is a rough guide that doesn&apos;t see muscle. Use the shape to picture your trend, not to judge yourself.</p>}
      </div>
    </div>
  );
}
