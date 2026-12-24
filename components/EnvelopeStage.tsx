"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { canvasTex } from "@/lib/draw";

/*
 * A kraft-paper document envelope on a plain white page. Drag to spin it, tap to open it: the string
 * unwinds, the flap swings back and the papers slide out. Then `onOpen` lets the page reveal its content.
 */

type G = CanvasRenderingContext2D;
const W = 1.6, H = 2.1, FLAP = 0.66;
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const easeIO = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

export type EnvelopeCfg = { kicker: string; title: string; sub: string; colors: [string, string, string] };

/** Kraft paper: warm brown with fine fibres and soft darker edges. */
function paintKraft(g: G, w: number, h: number, seed = 1) {
  const gr = g.createLinearGradient(0, 0, w, h);
  gr.addColorStop(0, "#d3ac76"); gr.addColorStop(1, "#c19a63");
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  let s = seed * 9301 + 49297;
  const rnd = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  for (let i = 0; i < 1400; i++) {
    const x = rnd() * w, y = rnd() * h, a = rnd() * Math.PI, l = 5 + rnd() * 20;
    g.strokeStyle = rnd() > 0.5 ? "rgba(96,64,24,.09)" : "rgba(255,238,200,.12)";
    g.lineWidth = 1;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  const v = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.max(w, h) * 0.75);
  v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(80,50,15,.22)");
  g.fillStyle = v; g.fillRect(0, 0, w, h);
}

function rr(g: G, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}

/** The front: kraft paper with a printed label sticker, a barcode and a red tab. */
function paintFront(g: G, w: number, h: number, c: EnvelopeCfg) {
  paintKraft(g, w, h, 3);
  g.fillStyle = "#d9281f"; g.fillRect(0, h * 0.56, 22, h * 0.13);
  const sx = 46, sy = h * 0.5, sw = w - 92, sh = h * 0.42;
  g.save(); g.shadowColor = "rgba(60,35,5,.35)"; g.shadowBlur = 14; g.shadowOffsetY = 5;
  g.fillStyle = "#fbf8f0"; rr(g, sx, sy, sw, sh, 10); g.fill(); g.restore();
  g.fillStyle = "#14182b"; g.textBaseline = "alphabetic"; g.textAlign = "left";
  g.font = "700 17px 'Space Mono',monospace"; g.fillText("PORTFOLIO · 2026", sx + 22, sy + 36);
  g.textAlign = "right"; g.fillText(c.kicker, sx + sw - 22, sy + 36); g.textAlign = "left";
  g.fillRect(sx + 22, sy + 50, sw - 44, 4);
  g.font = "700 76px 'Rozha One',serif"; g.fillText("CAREN", sx + 22, sy + 130);
  g.font = "600 19px 'Space Mono',monospace"; g.fillText("Netanya Caren Hilary", sx + 24, sy + 160);
  g.fillStyle = "#d9281f"; g.font = "700 40px 'Rozha One',serif"; g.fillText(c.title, sx + 22, sy + 215);
  g.fillStyle = "#14182b"; g.font = "600 17px 'Space Mono',monospace"; g.fillText(c.sub, sx + 24, sy + 242);
  let x = sx + 22; let n = 7;
  while (x < sx + sw - 30) { const bw = 2 + (n * 7) % 5; g.fillRect(x, sy + sh - 62, bw, 40); x += bw + 2 + ((n * 3) % 4); n += 5; }
  g.save(); g.translate(w * 0.72, h * 0.4); g.rotate(-0.2);
  g.strokeStyle = "rgba(217,40,31,.65)"; g.lineWidth = 4; rr(g, -78, -26, 156, 52, 8); g.stroke();
  g.fillStyle = "rgba(217,40,31,.7)"; g.font = "700 22px 'Space Mono',monospace"; g.textAlign = "center"; g.fillText("OPEN ME", 0, 8); g.restore();
}

function paintPaper(g: G, w: number, h: number, v: number, c: EnvelopeCfg, color: string) {
  g.fillStyle = color; g.fillRect(0, 0, w, h);
  g.fillStyle = v === 2 ? "#fff" : "#14182b";
  if (v === 0) {
    g.font = "700 44px 'Rozha One',serif"; g.textAlign = "left"; g.fillText(c.title, 22, 70);
    g.font = "600 13px 'Space Mono',monospace"; g.fillText(c.sub, 24, 94);
    for (let i = 0; i < 9; i++) { g.globalAlpha = 0.28; g.fillRect(24, 130 + i * 26, i % 3 === 2 ? w * 0.4 : w - 48, 6); }
  } else if (v === 1) {
    g.globalAlpha = 0.25; g.strokeStyle = "#14182b"; g.lineWidth = 1;
    for (let i = 0; i < 12; i++) { g.beginPath(); g.moveTo(0, 30 + i * 26); g.lineTo(w, 30 + i * 26); g.stroke(); g.beginPath(); g.moveTo(30 + i * 20, 0); g.lineTo(30 + i * 20, h); g.stroke(); }
    g.globalAlpha = 1; g.font = "700 30px 'Rozha One',serif"; g.textAlign = "left"; g.fillText("selected", 22, 60); g.fillText("work ✦", 22, 96);
  } else {
    g.font = "700 76px 'Rozha One',serif"; g.textAlign = "center"; g.fillText("✦", w / 2, h * 0.45);
    g.font = "600 15px 'Space Mono',monospace"; g.fillText("hi, welcome", w / 2, h * 0.58);
  }
  g.globalAlpha = 1;
}

function useFontsReady() {
  const [ok, setOk] = useState(false);
  useEffect(() => {
    let alive = true;
    const l = Promise.all([document.fonts.load("40px 'Rozha One'"), document.fonts.load("700 16px 'Space Mono'")]).catch(() => {});
    Promise.race([l, new Promise((r) => setTimeout(r, 1200))]).then(() => alive && setOk(true));
    return () => { alive = false; };
  }, []);
  return ok;
}

type Drag = { down: boolean; rot: number; vel: number; tilt: number; sx: number; sy: number; st: number; lx: number };

function Envelope({ cfg, open, drag }: { cfg: EnvelopeCfg; open: boolean; drag: React.MutableRefObject<Drag> }) {
  const root = useRef<THREE.Group>(null);
  const flap = useRef<THREE.Group>(null);
  const string = useRef<THREE.Group>(null);
  const papers = useRef<(THREE.Mesh | null)[]>([]);
  const t = useRef(0);
  const reduce = useMemo(() => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches, []);

  const mats = useMemo(() => {
    const front = new THREE.MeshStandardMaterial({ map: canvasTex(512, 672, (g, w, h) => paintFront(g, w, h, cfg)), roughness: 0.92 });
    const back = new THREE.MeshStandardMaterial({ map: canvasTex(512, 672, (g, w, h) => paintKraft(g, w, h, 7)), roughness: 0.95 });
    const edge = new THREE.MeshStandardMaterial({ color: "#a98250", roughness: 0.95 });
    const inner = new THREE.MeshStandardMaterial({ color: "#b48d58", roughness: 0.95 });
    const kt = canvasTex(256, 256, (g, w, h) => paintKraft(g, w, h, 5));
    kt.wrapS = kt.wrapT = THREE.RepeatWrapping;
    const flapM = new THREE.MeshStandardMaterial({ map: kt, roughness: 0.92 });
    const paper = cfg.colors.map((col, i) => new THREE.MeshStandardMaterial({ map: canvasTex(256, 340, (g, w, h) => paintPaper(g, w, h, i, cfg, col)), roughness: 0.9 }));
    const cream = new THREE.MeshStandardMaterial({ color: "#f1e6c9", roughness: 0.7 });
    const cord = new THREE.MeshStandardMaterial({ color: "#efe7d2", roughness: 0.8 });
    const shadow = new THREE.MeshBasicMaterial({
      map: canvasTex(256, 64, (g, w, h) => { const r = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); r.addColorStop(0, "rgba(40,30,15,.32)"); r.addColorStop(1, "rgba(40,30,15,0)"); g.save(); g.translate(0, h / 2); g.scale(1, h / w); g.translate(0, -w / 2); g.fillStyle = r; g.fillRect(0, 0, w, w); g.restore(); }),
      transparent: true, depthWrite: false,
    });
    return { front, back, edge, inner, flapM, paper, cream, cord, shadow, bodyF: [mkEdge(edge), mkEdge(edge), mkEdge(edge), mkEdge(edge), front, inner], bodyB: [mkEdge(edge), mkEdge(edge), mkEdge(edge), mkEdge(edge), inner, back] };
  }, [cfg]);

  const flapGeo = useMemo(() => {
    const r = 0.3, s = new THREE.Shape();
    s.moveTo(-W / 2, 0); s.lineTo(W / 2, 0); s.lineTo(W / 2, -FLAP + r);
    s.quadraticCurveTo(W / 2, -FLAP, W / 2 - r, -FLAP); s.lineTo(-W / 2 + r, -FLAP);
    s.quadraticCurveTo(-W / 2, -FLAP, -W / 2, -FLAP + r); s.lineTo(-W / 2, 0);
    return new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: false });
  }, []);

  const loops = useMemo(() => [0, 1, 2, 3, 4].map((k) => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2;
      pts.push(new THREE.Vector3(Math.cos(a) * (0.115 + k * 0.004), Math.sin(a) * (0.215 + k * 0.01) + (k % 2 ? 0.01 : -0.01), (k % 2) * 0.004));
    }
    return new THREE.CatmullRomCurve3(pts, true);
  }), []);
  const tail = useMemo(() => new THREE.CatmullRomCurve3([new THREE.Vector3(0.1, -0.2, 0), new THREE.Vector3(0.2, -0.35, 0.01), new THREE.Vector3(0.14, -0.52, 0.02), new THREE.Vector3(0.22, -0.66, 0.01)]), []);

  const papersSpec = useMemo(() => [
    { x: -0.07, z: 0.0, rot: 0.05, rise: 0.95 },
    { x: 0.02, z: 0.012, rot: -0.02, rise: 0.78 },
    { x: 0.1, z: 0.024, rot: -0.07, rise: 0.62 },
  ], []);

  useFrame((state, dt) => {
    const d = Math.min(dt, 0.05);
    t.current = clamp01(t.current + (open ? 1 : -1) * d / (reduce ? 0.01 : 2.4));
    const T = t.current;
    const s1 = easeIO(clamp01(T / 0.2));
    const s2 = easeIO(clamp01((T - 0.12) / 0.38));
    if (flap.current) flap.current.rotation.x = 2.6 * s2;
    if (string.current) { string.current.visible = s1 < 0.98; string.current.scale.setScalar(Math.max(0.001, 1 - s1)); string.current.rotation.z = s1 * 2.4; }
    papers.current.forEach((m, i) => {
      if (!m) return;
      const p = easeOut(clamp01((T - 0.45 - i * 0.1) / 0.42));
      const sp = papersSpec[i];
      m.position.set(sp.x * p, -0.2 + sp.rise * p, 0.004 + sp.z);
      m.rotation.z = sp.rot * p;
    });
    // spin: drag with inertia, then settle back to face the front
    const dr = drag.current, g = root.current;
    if (!dr.down) {
      dr.rot += dr.vel * d;
      dr.vel *= Math.exp(-d * 2.4);
      const target = Math.round(dr.rot / (Math.PI * 2)) * Math.PI * 2;
      dr.rot += (target - dr.rot) * (1 - Math.exp(-d * (open ? 3.2 : 0.55)));
      dr.tilt += (0 - dr.tilt) * (1 - Math.exp(-d * 4));
    }
    if (g) {
      const time = state.clock.elapsedTime;
      const sway = dr.down ? 0 : (open ? 0.05 : 0.3) * Math.sin(time * 0.9);
      g.rotation.y = dr.rot + sway;
      g.rotation.x = dr.tilt - 0.04 * s2;
      g.position.y = 0.06 * Math.sin(time * 1.3) - 0.12 * s2;
    }
  });

  return (
    <>
      <mesh position={[0, -1.5, -0.2]} material={mats.shadow}><planeGeometry args={[2.6, 0.5]} /></mesh>
      <group ref={root}>
        {/* the two body panels with a thin gap: the papers live between them */}
        <mesh position={[0, 0, 0.03]} material={mats.bodyF}><boxGeometry args={[W, H, 0.02]} /></mesh>
        <mesh position={[0, 0, -0.04]} material={mats.bodyB}><boxGeometry args={[W, H, 0.02]} /></mesh>
        <mesh position={[-W / 2 + 0.005, 0, -0.005]} material={mats.edge}><boxGeometry args={[0.012, H - 0.02, 0.09]} /></mesh>
        <mesh position={[W / 2 - 0.005, 0, -0.005]} material={mats.edge}><boxGeometry args={[0.012, H - 0.02, 0.09]} /></mesh>
        <mesh position={[0, -H / 2 + 0.005, -0.005]} material={mats.edge}><boxGeometry args={[W - 0.02, 0.012, 0.09]} /></mesh>
        {/* papers */}
        {papersSpec.map((_, i) => (
          <mesh key={i} ref={(m) => { papers.current[i] = m; }} position={[0, -0.2, 0.004 + papersSpec[i].z]} material={mats.paper[i]}>
            <boxGeometry args={[1.4, 1.7, 0.008]} />
          </mesh>
        ))}
        {/* button on the body, and the flap with its own button and the wound string */}
        <group position={[0, H / 2 - FLAP - 0.12, 0.045]} rotation={[Math.PI / 2, 0, 0]}>
          <mesh material={mats.cream}><cylinderGeometry args={[0.075, 0.075, 0.012, 28]} /></mesh>
          <mesh position={[0, 0.008, 0]} material={mats.edge}><cylinderGeometry args={[0.03, 0.03, 0.01, 18]} /></mesh>
        </group>
        <group position={[0, H / 2, 0.05]}>
          <group ref={flap}>
            <mesh geometry={flapGeo} material={mats.flapM} position={[0, 0, 0.002]} />
            <group position={[0, -FLAP + 0.14, 0.02]} rotation={[Math.PI / 2, 0, 0]}>
              <mesh material={mats.cream}><cylinderGeometry args={[0.075, 0.075, 0.012, 28]} /></mesh>
              <mesh position={[0, 0.008, 0]} material={mats.edge}><cylinderGeometry args={[0.03, 0.03, 0.01, 18]} /></mesh>
            </group>
          </group>
        </group>
        <group ref={string} position={[0, H / 2 - FLAP - 0.01, 0.085]}>
          {loops.map((c, i) => (
            <mesh key={i} material={mats.cord}><tubeGeometry args={[c, 48, 0.0065, 6, true]} /></mesh>
          ))}
          <mesh material={mats.cord}><tubeGeometry args={[tail, 24, 0.0065, 6, false]} /></mesh>
        </group>
      </group>
    </>
  );
}

function mkEdge(m: THREE.Material) { return m; }

export default function EnvelopeStage({ cfg, opened, onOpen }: { cfg: EnvelopeCfg; opened: boolean; onOpen: () => void }) {
  const fonts = useFontsReady();
  const [open, setOpen] = useState(false);
  const drag = useRef<Drag>({ down: false, rot: 0, vel: 0, tilt: 0, sx: 0, sy: 0, st: 0, lx: 0 });
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const doOpen = () => {
    if (open) return;
    setOpen(true);
    timer.current = window.setTimeout(onOpen, 2300);
  };

  return (
    <div
      className={"envstage" + (opened ? " done" : "")}
      onPointerDown={(e) => {
        const d = drag.current;
        d.down = true; d.sx = e.clientX; d.sy = e.clientY; d.st = performance.now(); d.lx = e.clientX; d.vel = 0;
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (!d.down) return;
        const dx = e.clientX - d.lx; d.lx = e.clientX;
        d.rot += dx * 0.011;
        d.vel = d.vel * 0.6 + (dx * 0.011 * 60) * 0.4;
      }}
      onPointerUp={(e) => {
        const d = drag.current;
        d.down = false;
        const moved = Math.hypot(e.clientX - d.sx, e.clientY - d.sy);
        if (moved < 8 && performance.now() - d.st < 600) { d.vel = 0; doOpen(); }
      }}
      onPointerCancel={() => { drag.current.down = false; }}
    >
      {fonts && (
        <Canvas dpr={[1, 2]} flat gl={{ alpha: true, antialias: true }} camera={{ position: [0, 0.1, 5.3], fov: 30 }}>
          <ambientLight intensity={1.15} />
          <directionalLight position={[3, 4, 5]} intensity={1.7} />
          <directionalLight position={[-4, 1, 3]} intensity={0.55} />
          <Envelope cfg={cfg} open={open} drag={drag} />
        </Canvas>
      )}
      <div className="envbubble" aria-hidden="true">Good things come to those who open ✦</div>
      <div className="envscribble" aria-hidden="true">made by<br />caren ♡</div>
      <div className="envhint">{open ? "" : "drag to spin · tap to open"}</div>
    </div>
  );
}
