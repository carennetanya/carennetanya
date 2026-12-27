"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { RoundedBox, useCursor } from "@react-three/drei";
import { ME } from "@/lib/me";
import { player, usePlayer } from "@/lib/playlist";
import {
  canvasTex, paintCloth, paintEnvelope, paintIdBack, paintIdCard, paintKnit, paintTag, paintWeave, paintWardrobeDoor, paintWardrobeMirror,
  GOLD, OAK, WOOD, WOOD_DARK, WOOD_TRIM,
} from "@/lib/draw";
import { DOOR_DELAY, DOOR_DURATION, type IntroState, type SectionKey } from "@/lib/types";

type V3 = [number, number, number];
const W = 2.2, H = 5.4, D = 1.7;
/** Doors stop short of the frieze so the opening door never clips it. */
const DOOR_H = H - 0.2;
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const easeOutBack = (t: number) => {
  const c1 = 1.1, c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};

/* ---------- small building blocks ---------- */
export function Box({ s, p = [0, 0, 0], r = [0, 0, 0], c = "#fff", ro = 0.7, m }: {
  s: V3; p?: V3; r?: V3; c?: string; ro?: number; m?: THREE.Material | THREE.Material[];
}) {
  return (
    <mesh position={p} rotation={r} castShadow receiveShadow material={m}>
      <boxGeometry args={s} />
      {!m && <meshStandardMaterial color={c} roughness={ro} />}
    </mesh>
  );
}
export function Cyl({ r, h, p, rot = [0, 0, 0], c, ro = 0.5 }: { r: number; h: number; p: V3; rot?: V3; c: string; ro?: number }) {
  return (
    <mesh position={p} rotation={rot} castShadow receiveShadow>
      <cylinderGeometry args={[r, r, h, 32]} />
      <meshStandardMaterial color={c} roughness={ro} />
    </mesh>
  );
}
/** Six materials for a box; the texture goes on one face (4 = +z front, 5 = -z back). */
function faceMats(tex: THREE.Texture, base: string, face: number, ro = 0.7) {
  return [0, 1, 2, 3, 4, 5].map(
    (i) => new THREE.MeshStandardMaterial(i === face ? { map: tex, roughness: ro } : { color: base, roughness: ro }),
  );
}

/* ---------- a clickable, hoverable object ---------- */
function Item({ k, pos, rot = [0, 0, 0], active, hover, setHover, onPick, children }: {
  k: SectionKey; pos: V3; rot?: V3; active: boolean; hover: SectionKey | null;
  setHover: (k: SectionKey | null) => void; onPick: (k: SectionKey) => void; children: React.ReactNode;
}) {
  const g = useRef<THREE.Group>(null);
  const sc = useRef(1);
  useFrame((_, dt) => {
    if (!g.current) return;
    const t = hover === k && active ? 1.07 : 1;
    sc.current += (t - sc.current) * Math.min(1, dt * 12);
    g.current.scale.setScalar(sc.current);
    g.current.position.y = pos[1] + (sc.current - 1) * 1.4;
  });
  return (
    <group
      ref={g}
      position={pos}
      rotation={rot}
      onPointerOver={(e) => { if (!active) return; e.stopPropagation(); setHover(k); }}
      onPointerOut={() => setHover(null)}
      onClick={(e) => { if (!active) return; e.stopPropagation(); onPick(k); }}
    >
      {children}
    </group>
  );
}

/* ---------- wardrobe doors ---------- */
function ClosedDoor({ x, knob }: { x: number; knob: "left" | "right" }) {
  const mats = useMemo(
    () => faceMats(canvasTex(440, 1040, (g, w, h) => paintWardrobeDoor(g, w, h, knob)), WOOD, 4, 0.5),
    [knob],
  );
  return <Box s={[W, DOOR_H, D]} p={[x, DOOR_H / 2, 0]} m={mats} />;
}

function Door({ intro, children }: { intro: React.MutableRefObject<IntroState>; children?: React.ReactNode }) {
  const hinge = useRef<THREE.Group>(null);
  const mats = useMemo(() => {
    const outer = canvasTex(440, 1040, (g, w, h) => paintWardrobeDoor(g, w, h, "left"));
    const inner = canvasTex(440, 1040, paintWardrobeMirror);
    return [
      ...[0, 1, 2, 3].map(() => new THREE.MeshStandardMaterial({ color: WOOD, roughness: 0.6 })),
      new THREE.MeshStandardMaterial({ map: outer, roughness: 0.5 }),
      new THREE.MeshStandardMaterial({ map: inner, roughness: 0.35 }),
    ];
  }, []);
  useFrame(({ clock }) => {
    if (!hinge.current) return;
    const s = intro.current.start;
    const k = s === -1 ? 0 : clamp01((clock.elapsedTime - s - DOOR_DELAY) / DOOR_DURATION);
    hinge.current.rotation.y = 2.35 * easeOutBack(k);
  });
  return (
    <group ref={hinge} position={[W / 2, 0, D / 2]}>
      <Box s={[W, DOOR_H, 0.07]} p={[-W / 2, DOOR_H / 2, 0.035]} m={mats} />
      {children}
    </group>
  );
}

/* ---------- the four objects ---------- */
/** A lid that swings open on a spring (with a touch of overshoot) when `open` turns true. */
function Hinged({ open, pos, angle = 1.85, children }: { open: boolean; pos: V3; angle?: number; children: React.ReactNode }) {
  const g = useRef<THREE.Group>(null);
  const st = useRef({ a: 0, v: 0 });
  useFrame((_, dt) => {
    const d = Math.min(dt, 0.05), q = st.current;
    q.v += ((open ? 1 : 0) - q.a) * 90 * d;
    q.v *= Math.exp(-d * 11);
    q.a += q.v * d;
    if (g.current) g.current.rotation.x = -angle * q.a;
  });
  return <group ref={g} position={pos}>{children}</group>;
}

const Soft = ({ s, p, r = 0, rad = 0.05, m }: { s: V3; p: V3; r?: number; rad?: number; m: THREE.Material }) => (
  <RoundedBox args={s} radius={rad} smoothness={3} position={p} rotation={[0, r, 0]} castShadow receiveShadow material={m} />
);

/* ---- About: the two-sided student pass, clipped to the top of the mirror ---- */
function About3D() {
  const sway = useRef<THREE.Group>(null);
  const [front, back] = useMemo(() => {
    const mk = (fn: (g: CanvasRenderingContext2D, w: number, h: number) => void) => {
      const cv = document.createElement("canvas");
      cv.width = 768; cv.height = 474;
      fn(cv.getContext("2d")!, 768, 474);
      const t = new THREE.CanvasTexture(cv);
      t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
      return t;
    };
    return [mk(paintIdCard), mk(paintIdBack)];
  }, []);
  // paint the front again once the photo has loaded
  useEffect(() => {
    const img = new Image();
    img.onload = () => {
      const cv = front.image as HTMLCanvasElement;
      paintIdCard(cv.getContext("2d")!, cv.width, cv.height, img);
      front.needsUpdate = true;
    };
    img.src = ME.photo;
  }, [front]);
  const mats = useMemo(() => {
    const side = new THREE.MeshStandardMaterial({ color: "#ee3b80", roughness: 0.6 });
    return [side, side, side, side,
      new THREE.MeshStandardMaterial({ map: front, roughness: 0.45 }),
      new THREE.MeshStandardMaterial({ map: back, roughness: 0.45 })];
  }, [front, back]);
  useFrame(({ clock }) => { if (sway.current) sway.current.rotation.z = Math.sin(clock.elapsedTime / 1.1) * 0.012; });
  return (
    <group ref={sway}>
      <Box s={[1.0, 0.617, 0.02]} p={[0, -0.31, 0]} m={mats} />
      <Box s={[0.22, 0.09, 0.05]} p={[0, 0.0, 0]} c={GOLD} ro={0.25} />
      <Box s={[0.16, 0.05, 0.03]} p={[0, -0.06, 0.012]} c="#b98a2e" ro={0.3} />
      <Box s={[0.14, 0.05, 0.022]} p={[-0.3, -0.03, 0.002]} r={[0, 0, 0.5]} c="#cfe83a" ro={0.8} />
      <Box s={[0.14, 0.05, 0.022]} p={[0.3, -0.03, 0.002]} r={[0, 0, -0.5]} c="#cfe83a" ro={0.8} />
    </group>
  );
}

/* ---- Top shelf: a music box with spinning discs and floating notes ---- */
function paintDisc(g: CanvasRenderingContext2D, w: number, h: number, hue: number) {
  const cx = w / 2, cy = h / 2, R = w / 2;
  const base = g.createRadialGradient(cx, cy, R * 0.12, cx, cy, R);
  base.addColorStop(0, "#ff8f84"); base.addColorStop(1, "#e2584d");
  g.fillStyle = base; g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.fill();
  g.lineWidth = 1.2;
  for (let r = R * 0.34; r < R * 0.97; r += R * 0.045) { g.strokeStyle = `rgba(120,25,25,${0.16 + 0.1 * Math.sin(r)})`; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke(); }
  // a soft sheen that makes the spin readable
  const sh = g.createConicGradient(hue, cx, cy);
  sh.addColorStop(0, "rgba(255,255,255,0)"); sh.addColorStop(0.08, "rgba(255,235,225,.5)"); sh.addColorStop(0.16, "rgba(255,255,255,0)");
  sh.addColorStop(0.5, "rgba(255,255,255,0)"); sh.addColorStop(0.58, "rgba(255,235,225,.5)"); sh.addColorStop(0.66, "rgba(255,255,255,0)"); sh.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = sh; g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.arc(cx, cy, R * 0.3, 0, Math.PI * 2, true); g.fill();
  g.fillStyle = "#16224a"; g.beginPath(); g.arc(cx, cy, R * 0.3, 0, Math.PI * 2); g.fill();
  g.strokeStyle = "rgba(255,170,160,.7)"; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, R * 0.22, 0, Math.PI * 2); g.stroke();
  g.fillStyle = "#e9e3ff"; g.beginPath(); g.arc(cx, cy, R * 0.035, 0, Math.PI * 2); g.fill();
}

function noteTex(ch: string) {
  return canvasTex(96, 96, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.font = "700 74px 'DM Sans', serif"; g.textAlign = "center"; g.textBaseline = "middle";
    g.shadowColor = "rgba(255,120,110,.95)"; g.shadowBlur = 14; g.fillStyle = "#fff4f0";
    g.fillText(ch, w / 2, h / 2 + 4);
  });
}

function MusicBox({ active }: { active: boolean }) {
  const { open } = usePlayer();
  const [hov, setHov] = useState(false);
  useCursor(hov && active);
  const o = useRef(0); // 0 closed .. 1 open
  const t0 = useRef(-1); // when the lid finished opening: the notes burst out from here
  const lid = useRef<THREE.Group>(null);
  const inner = useRef<THREE.Group>(null);
  const disc1 = useRef<THREE.Mesh>(null);
  const disc2 = useRef<THREE.Group>(null);
  const ring = useRef<THREE.Mesh>(null);
  const body = useRef<THREE.Group>(null);
  const tex = useMemo(() => [canvasTex(256, 256, (g, w, h) => paintDisc(g, w, h, 0.4)), canvasTex(256, 256, (g, w, h) => paintDisc(g, w, h, 2.1))], []);
  const notes = useMemo(() => ["\u266A", "\u266B", "\u266A", "\u266B", "\u266A", "\u266B"].map((c) => noteTex(c)), []);
  const sprites = useRef<(THREE.Sprite | null)[]>([]);
  useFrame((st, dt) => {
    const t = st.clock.elapsedTime;
    const d = Math.min(dt, 0.05);
    o.current = THREE.MathUtils.clamp(o.current + (open ? d / 0.9 : -d / 0.6), 0, 1);
    const e = easeIO(o.current);
    if (open && o.current >= 0.55 && t0.current < 0) t0.current = t;
    if (!open && o.current <= 0) t0.current = -1;
    if (lid.current) lid.current.rotation.x = THREE.MathUtils.lerp(1.5, -0.24, e);
    if (inner.current) inner.current.visible = o.current > 0.02;
    if (body.current) body.current.position.y = !open && hov && active ? Math.sin(t * 9) * 0.006 + 0.01 : 0;
    const spin = Math.max(0, (o.current - 0.4) / 0.6);
    if (disc1.current) disc1.current.rotation.y += d * 3.2 * spin;
    if (disc2.current) {
      disc2.current.rotation.y += d * 1.8 * spin;
      disc2.current.position.y = 0.42 + 0.3 * e + Math.sin(t * 1.3) * 0.025 * e;
      disc2.current.scale.setScalar(Math.max(0.001, e));
    }
    if (ring.current) { ring.current.rotation.z = t * 0.5; ring.current.rotation.x = 1.0 + Math.sin(t * 0.7) * 0.08; }
    sprites.current.forEach((sp, i) => {
      if (!sp) return;
      const m = sp.material as THREE.SpriteMaterial;
      if (t0.current < 0 || !open) {
        // closed: one small note bobs above the lid as a hint to tap it
        const on = i === 0 && o.current < 0.05;
        sp.position.set(0.1, 0.62 + Math.sin(t * 2.1) * 0.05, 0.1);
        sp.scale.setScalar(on ? 0.2 : 0.001);
        m.opacity = on ? 0.55 + 0.25 * Math.sin(t * 2.1) : 0;
        return;
      }
      const since = t - t0.current;
      const pop = Math.min(1, since * 2.2 + i * 0.0);
      const ph = (since * 0.3 + i / notes.length) % 1;
      const burst = Math.exp(-since * 1.6);
      sp.position.set(0.15 + Math.sin(ph * 6.2 + i * 1.7) * 0.4 + (i - 2.5) * (0.12 + 0.2 * burst), 0.7 + ph * 0.5 + burst * 0.1, 0.12 + Math.cos(ph * 5 + i) * 0.1);
      const sc = (0.2 + 0.12 * Math.sin(Math.min(1, ph * 1.3) * Math.PI)) * Math.max(0.001, easeOutBack(pop));
      sp.scale.set(sc, sc, 1);
      m.opacity = Math.max(Math.sin(ph * Math.PI), 0.35 * burst) * 0.95;
    });
  });
  const coral = "#e8665b", deep = "#c24a41";
  return (
    <group
      onPointerOver={(e) => { e.stopPropagation(); setHov(true); }}
      onPointerOut={() => setHov(false)}
      onClick={(e) => { if (!active) return; e.stopPropagation(); player.toggleBox(); }}
    >
      <group ref={body}>
        <RoundedBox args={[1.5, 0.3, 0.78]} radius={0.05} smoothness={3} position={[0, 0.18, 0]} castShadow receiveShadow>
          <meshStandardMaterial color={coral} roughness={0.55} />
        </RoundedBox>
        <RoundedBox args={[1.54, 0.05, 0.82]} radius={0.02} smoothness={2} position={[0, 0.345, 0]} castShadow>
          <meshStandardMaterial color={deep} roughness={0.5} />
        </RoundedBox>
        {[[-0.65, -0.3], [0.65, -0.3], [-0.65, 0.3], [0.65, 0.3]].map(([x, z], i) => (
          <mesh key={i} position={[x, 0.025, z]}><cylinderGeometry args={[0.05, 0.06, 0.05, 14]} /><meshStandardMaterial color="#b5372f" roughness={0.6} /></mesh>
        ))}
        <Box s={[0.34, 0.09, 0.012]} p={[0.46, 0.17, 0.394]} c="#f6d8d2" ro={0.5} />
        {[-0.36, -0.24, -0.12].map((x, i) => <Cyl key={i} r={0.028} h={0.02} p={[x, 0.18, 0.4]} rot={[Math.PI / 2, 0, 0]} c="#fff1ec" ro={0.4} />)}
        <Cyl r={0.03} h={0.02} p={[0.1, 0.18, 0.4]} rot={[Math.PI / 2, 0, 0]} c={open ? "#5affa0" : "#ffd24a"} ro={0.4} />
        {/* the clasp on the lid */}
        <Box s={[0.12, 0.05, 0.02]} p={[0, 0.375, 0.405]} c="#ffd98a" ro={0.35} />
        {/* the lid, hinged at the back edge: down over the platter when closed, tilted back when open */}
        <group ref={lid} position={[0, 0.372, -0.38]} rotation={[1.5, 0, 0]}>
          <mesh position={[0, 0.39, 0]}>
            <boxGeometry args={[1.46, 0.78, 0.022]} />
            <meshStandardMaterial color="#ff7a6e" transparent opacity={0.34} roughness={0.15} metalness={0.1} depthWrite={false} />
          </mesh>
          <mesh position={[0, 0.39, 0]}>
            <boxGeometry args={[1.5, 0.82, 0.01]} />
            <meshStandardMaterial color="#d9574c" transparent opacity={0.0} />
          </mesh>
          <Box s={[1.5, 0.03, 0.04]} p={[0, 0.78, 0]} c={deep} ro={0.5} />
        </group>
        <Box s={[1.5, 0.03, 0.04]} p={[0, 0.372, -0.38]} c={deep} ro={0.5} />
      </group>
      <group ref={inner} visible={false}>
        <Cyl r={0.34} h={0.04} p={[-0.18, 0.39, 0.02]} c="#f08c82" ro={0.5} />
        <mesh ref={disc1} position={[-0.18, 0.425, 0.02]} castShadow>
          <cylinderGeometry args={[0.31, 0.31, 0.012, 48]} />
          <meshStandardMaterial map={tex[0]} roughness={0.35} metalness={0.15} />
        </mesh>
        <Cyl r={0.022} h={0.1} p={[0.5, 0.42, -0.2]} c="#f3d6d0" ro={0.4} />
        <Box s={[0.34, 0.016, 0.02]} p={[0.37, 0.47, -0.12]} r={[0, 0.9, 0]} c="#f6e6e1" ro={0.35} />
        <group position={[0.18, 0.42, 0]} ref={disc2}>
          <group rotation={[-0.75, 0, 0.35]}>
            <mesh castShadow>
              <cylinderGeometry args={[0.34, 0.34, 0.012, 48]} />
              <meshStandardMaterial map={tex[1]} roughness={0.35} metalness={0.15} />
            </mesh>
          </group>
          <mesh ref={ring}>
            <torusGeometry args={[0.46, 0.008, 8, 72]} />
            <meshBasicMaterial color="#ffe9e4" toneMapped={false} />
          </mesh>
        </group>
        <pointLight position={[0, 0.9, 0.3]} intensity={0.9} distance={2.2} color="#ff9a8d" />
      </group>
      {notes.map((t, i) => (
        <sprite key={i} ref={(el) => { sprites.current[i] = el; }} scale={[0.001, 0.001, 1]}>
          <spriteMaterial map={t} transparent depthWrite={false} toneMapped={false} opacity={0} />
        </sprite>
      ))}
    </group>
  );
}

/* ---- Skills: a jewelry box whose lid swings open ---- */
const SK_HOME = new THREE.Vector3(0, 0, 0);
const SK_P1 = new THREE.Vector3(0.3, 0.25, 4.2);
const SK_P2 = new THREE.Vector3(7.0, 4.6, 4.4);
const SK_DESK = new THREE.Vector3(10.75, -0.22, -0.3);

/** `out`: the jewelry box lifts out of the wardrobe, flies to the desk, lands and its lid opens (`onLid` tells the room). */
function Skills3D({ out, onLid }: { out: boolean; onLid: (v: boolean) => void }) {
  const box = useRef<THREE.Group>(null);
  const prog = useRef(0);
  const wait = useRef(0);
  const lidRef = useRef(false);
  const [open, setOpen] = useState(false);
  useFrame((_, dt) => {
    const d = Math.min(dt, 0.05);
    if (out) { wait.current = 0; prog.current = Math.min(1, prog.current + d / FLY_OUT); }
    else if (prog.current > 0) { wait.current += d; if (wait.current > FLY_WAIT) prog.current = Math.max(0, prog.current - d / FLY_BACK); }
    const want = out && prog.current >= 0.999;
    if (want !== lidRef.current) { lidRef.current = want; setOpen(want); onLid(want); }
    const g = box.current;
    if (!g) return;
    const u = easeIO(prog.current), v = 1 - u;
    g.position.set(
      v * v * v * SK_HOME.x + 3 * v * v * u * SK_P1.x + 3 * v * u * u * SK_P2.x + u * u * u * SK_DESK.x,
      v * v * v * SK_HOME.y + 3 * v * v * u * SK_P1.y + 3 * v * u * u * SK_P2.y + u * u * u * SK_DESK.y,
      v * v * v * SK_HOME.z + 3 * v * v * u * SK_P1.z + 3 * v * u * u * SK_P2.z + u * u * u * SK_DESK.z,
    );
    const arc = Math.sin(Math.PI * u);
    g.rotation.set(arc * 0.18, arc * 0.7, arc * -0.2);
    g.scale.setScalar(1 + arc * 0.1);
  });
  const velvet = useMemo(() => new THREE.MeshStandardMaterial({ color: "#7a2a3a", roughness: 0.95 }), []);
  const rings: V3[] = [[-0.3, 0.16, 0.18], [-0.12, 0.16, 0.22], [0.08, 0.16, 0.2]];
  return (
    <group ref={box}>
      {/* body: open-topped, cream lacquer with gold edges */}
      <Box s={[1.2, 0.06, 0.8]} p={[0, 0.03, 0]} c="#f3e6d8" ro={0.35} />
      <Box s={[1.2, 0.34, 0.05]} p={[0, 0.23, 0.375]} c="#f3e6d8" ro={0.35} />
      <Box s={[1.2, 0.34, 0.05]} p={[0, 0.23, -0.375]} c="#f3e6d8" ro={0.35} />
      <Box s={[0.05, 0.34, 0.8]} p={[-0.575, 0.23, 0]} c="#f3e6d8" ro={0.35} />
      <Box s={[0.05, 0.34, 0.8]} p={[0.575, 0.23, 0]} c="#f3e6d8" ro={0.35} />
      <Box s={[1.22, 0.025, 0.82]} p={[0, 0.41, 0]} c={GOLD} ro={0.25} />
      <Box s={[1.22, 0.02, 0.02]} p={[0, 0.1, 0.4]} c={GOLD} ro={0.25} />
      {[-0.52, 0.52].map((x) => <Box key={x} s={[0.1, 0.04, 0.1]} p={[x, -0.01, 0.32]} c={GOLD} ro={0.3} />)}
      {/* velvet lining */}
      <Box s={[1.08, 0.1, 0.7]} p={[0, 0.11, 0]} m={velvet} />
      <mesh position={[-0.3, 0.18, 0.18]}><cylinderGeometry args={[0.075, 0.075, 0.08, 18]} /><primitive object={velvet} attach="material" /></mesh>
      <mesh position={[0.35, 0.18, -0.12]}><boxGeometry args={[0.3, 0.07, 0.26]} /><meshStandardMaterial color="#a64a5c" roughness={0.9} /></mesh>
      {/* jewellery: pearls, a gold chain, rings, earrings */}
      <mesh position={[-0.28, 0.2, -0.12]} rotation={[1.45, 0, 0]} castShadow><torusGeometry args={[0.2, 0.03, 10, 28]} /><meshStandardMaterial color="#f6f1ea" roughness={0.2} metalness={0.2} /></mesh>
      <mesh position={[0.25, 0.2, 0.15]} rotation={[1.5, 0, 0.3]} castShadow><torusGeometry args={[0.16, 0.012, 8, 36]} /><meshStandardMaterial color={GOLD} roughness={0.25} metalness={0.9} /></mesh>
      {rings.map((p, i) => (
        <group key={i} position={p}>
          <mesh rotation={[0.2, 0, 0]} castShadow><torusGeometry args={[0.05, 0.014, 8, 20]} /><meshStandardMaterial color={GOLD} roughness={0.2} metalness={0.95} /></mesh>
          <mesh position={[0, 0.06, 0]}><octahedronGeometry args={[0.026, 0]} /><meshStandardMaterial color={["#e0405a", "#4fa8ff", "#6ee0a8"][i]} roughness={0.1} metalness={0.3} /></mesh>
        </group>
      ))}
      {[0.28, 0.4].map((x, i) => <mesh key={i} position={[x, 0.2, -0.12]} castShadow><sphereGeometry args={[0.028, 12, 10]} /><meshStandardMaterial color="#f6f1ea" roughness={0.15} metalness={0.3} /></mesh>)}
      {/* lid, hinged along the back edge */}
      <Hinged open={open} pos={[0, 0.42, -0.4]}>
        <Box s={[1.2, 0.1, 0.8]} p={[0, 0.05, 0.4]} c="#f3e6d8" ro={0.35} />
        <Box s={[1.0, 0.014, 0.6]} p={[0, 0.107, 0.4]} c="#e9c9cf" ro={0.4} />
        <Box s={[1.22, 0.03, 0.03]} p={[0, 0.05, 0.8]} c={GOLD} ro={0.25} />
        <Box s={[1.08, 0.012, 0.7]} p={[0, -0.002, 0.4]} m={velvet} />
        <Box s={[0.14, 0.14, 0.03]} p={[0, -0.02, 0.81]} c={GOLD} ro={0.25} />
        <mesh position={[0, 0.125, 0.4]}><sphereGeometry args={[0.04, 14, 10]} /><meshStandardMaterial color={GOLD} roughness={0.25} metalness={0.9} /></mesh>
      </Hinged>
    </group>
  );
}

/* ---- Selected work: folded sweaters and an IoT storage box ---- */
function Wire({ pts, c }: { pts: V3[]; c: string }) {
  const curve = useMemo(() => new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), [pts]);
  return <mesh castShadow><tubeGeometry args={[curve, 24, 0.011, 6, false]} /><meshStandardMaterial color={c} roughness={0.5} /></mesh>;
}

function IoTParts() {
  const heads = useMemo(() => Array.from({ length: 10 }, (_, i) => -0.19 + i * 0.042), []);
  return (
    <group position={[0, 0.06, 0]}>
      {/* ESP32-style dev board */}
      <group position={[-0.2, 0.014, 0.06]} rotation={[0, 0.35, 0]}>
        <Box s={[0.5, 0.024, 0.24]} c="#16202b" ro={0.5} />
        <Box s={[0.2, 0.03, 0.16]} p={[-0.1, 0.027, 0]} c="#b9c0c8" ro={0.3} />
        <Box s={[0.07, 0.04, 0.09]} p={[0.235, 0.03, 0]} c="#9aa3ad" ro={0.3} />
        <Box s={[0.06, 0.006, 0.12]} p={[-0.22, 0.015, 0]} c="#c9a24a" ro={0.4} />
        <Box s={[0.05, 0.02, 0.05]} p={[0.1, 0.022, 0.03]} c="#0a0d12" ro={0.4} />
        {heads.map((x, i) => (
          <group key={i}>
            <Box s={[0.012, 0.03, 0.012]} p={[x + 0.02, 0.02, 0.11]} c="#d4a64a" ro={0.3} />
            <Box s={[0.012, 0.03, 0.012]} p={[x + 0.02, 0.02, -0.11]} c="#d4a64a" ro={0.3} />
          </group>
        ))}
        <Box s={[0.44, 0.02, 0.022]} p={[0.0, 0.012, 0.11]} c="#0a0d12" ro={0.5} />
        <Box s={[0.44, 0.02, 0.022]} p={[0.0, 0.012, -0.11]} c="#0a0d12" ro={0.5} />
      </group>
      {/* HC-SR04 ultrasonic sensor */}
      <group position={[0.22, 0.012, 0.14]} rotation={[0, -0.3, 0]}>
        <Box s={[0.4, 0.02, 0.18]} c="#1f5fa8" ro={0.5} />
        {[-0.1, 0.1].map((x) => (
          <group key={x} position={[x, 0.05, 0]}>
            <Cyl r={0.062} h={0.07} p={[0, 0, 0]} c="#c8ced6" ro={0.3} />
            <Cyl r={0.045} h={0.005} p={[0, 0.036, 0]} c="#1b1f26" ro={0.6} />
          </group>
        ))}
        <Box s={[0.1, 0.03, 0.03]} p={[0, 0.025, 0.07]} c="#c8ced6" ro={0.3} />
        {[-0.045, -0.015, 0.015, 0.045].map((x) => <Box key={x} s={[0.012, 0.03, 0.012]} p={[x, 0.02, -0.09]} c="#d4a64a" ro={0.3} />)}
      </group>
      {/* PIR motion sensor */}
      <group position={[0.2, 0.012, -0.15]} rotation={[0, 0.5, 0]}>
        <Box s={[0.2, 0.02, 0.2]} c="#2a8a4c" ro={0.5} />
        <mesh position={[0, 0.02, 0]}><sphereGeometry args={[0.085, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color="#f4f1ea" roughness={0.4} /></mesh>
        <Cyl r={0.055} h={0.025} p={[0, 0.02, 0]} c="#cfcabd" ro={0.5} />
      </group>
      {/* DHT temperature sensor */}
      <group position={[-0.02, 0.07, -0.17]}>
        <Box s={[0.1, 0.12, 0.05]} c="#e8e8ec" ro={0.5} />
        {[-0.03, 0, 0.03].map((x) => [0.03, 0, -0.03].map((y) => <Box key={x + "_" + y} s={[0.012, 0.012, 0.006]} p={[x, y, 0.026]} c="#2a2d35" />))}
      </group>
      {/* LEDs and a resistor */}
      {([[-0.43, "#ff4b55"], [-0.37, "#ffd24a"], [-0.31, "#4bff8a"]] as [number, string][]).map(([x, c]) => (
        <group key={x} position={[x, 0.03, -0.16]}>
          <Cyl r={0.018} h={0.05} p={[0, 0, 0]} c={c} ro={0.2} />
          <mesh position={[0, 0.03, 0]}><sphereGeometry args={[0.018, 10, 8]} /><meshBasicMaterial color={c} toneMapped={false} /></mesh>
        </group>
      ))}
      <Cyl r={0.012} h={0.07} p={[-0.1, 0.014, -0.2]} rot={[0, 0, Math.PI / 2]} c="#d8c39a" />
      {/* jumper wires between the parts */}
      <Wire pts={[[-0.05, 0.05, 0.1], [0.05, 0.12, 0.16], [0.15, 0.1, 0.18], [0.2, 0.04, 0.16]]} c="#e8504a" />
      <Wire pts={[[-0.03, 0.05, 0.03], [0.08, 0.14, 0.08], [0.16, 0.09, 0.14], [0.22, 0.04, 0.17]]} c="#1b1f26" />
      <Wire pts={[[-0.06, 0.05, -0.03], [0.04, 0.13, -0.08], [0.14, 0.1, -0.14], [0.2, 0.04, -0.15]]} c="#f2c14e" />
      <Wire pts={[[-0.08, 0.05, 0.12], [-0.02, 0.1, 0.2], [0.1, 0.08, 0.22], [0.17, 0.04, 0.2]]} c="#3fbf6a" />
      <Wire pts={[[-0.1, 0.05, -0.06], [-0.1, 0.12, -0.14], [-0.04, 0.1, -0.18], [-0.02, 0.06, -0.17]]} c="#3a7bd5" />
      <Wire pts={[[-0.4, 0.04, -0.14], [-0.3, 0.11, -0.05], [-0.22, 0.09, 0.0], [-0.18, 0.04, 0.02]]} c="#e0902d" />
    </group>
  );
}

/** Where the storage box goes: the desk by the laptop, in this Item's local space (desk top is world y 2.57, x 9.6+0.5). */
const BOX_HOME = new THREE.Vector3(0.5, 0, 0.03);
const BOX_P1 = new THREE.Vector3(0.8, 0.2, 4.1);
const BOX_P2 = new THREE.Vector3(7.0, 7.0, 4.4);
const BOX_DESK = new THREE.Vector3(10.4, 1.03, -0.12);
const FLY_OUT = 1.9, FLY_BACK = 1.4, FLY_WAIT = 0.35;
const easeIO = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);


/* ---- the four work folders that rise out of the storage box ---- */
export type FolderKey = "wins" | "projects" | "campus" | "certs";
const FOLDERS: { k: FolderKey; title: string; sub: string; bg: string; fg: string }[] = [
  { k: "wins", title: "WINS", sub: "Work & Competition", bg: "#c9a26b", fg: "#3b2412" },
  { k: "projects", title: "PROJECTS", sub: "Everything I built", bg: "#c9a26b", fg: "#3b2412" },
  { k: "campus", title: "CAMPUS", sub: "Campus experiences", bg: "#c9a26b", fg: "#3b2412" },
  { k: "certs", title: "CERTIFICATES", sub: "All my certificates", bg: "#c9a26b", fg: "#3b2412" },
];
const FW = 0.46, FH = 0.62, FT = 0.018;

function paintFolder(g: CanvasRenderingContext2D, w: number, h: number, f: (typeof FOLDERS)[number]) {
  g.fillStyle = f.bg; g.fillRect(0, 0, w, h);
  g.strokeStyle = f.fg; g.globalAlpha = 0.35; g.lineWidth = 6; g.strokeRect(10, 10, w - 20, h - 20); g.globalAlpha = 1;
  g.fillStyle = f.fg; g.textAlign = "left"; g.textBaseline = "alphabetic";
  let size = 36;
  do { g.font = "700 " + size + "px 'Rozha One', serif"; size -= 2; } while (g.measureText(f.title).width > w - 52 && size > 14);
  g.fillText(f.title, 26, 66);
  g.font = "600 22px 'Space Mono', monospace";
  const words = f.sub.split(" "); let line = "", y = 104;
  for (const wd of words) {
    const t = line ? line + " " + wd : wd;
    if (g.measureText(t).width > w - 52 && line) { g.fillText(line, 28, y); y += 26; line = wd; } else line = t;
  }
  g.fillText(line, 28, y);
  const ruleY = y + 24;
  g.globalAlpha = 0.5; g.fillRect(28, ruleY, w - 56, 4); g.globalAlpha = 1;
}

function Folder({ f, i, fp, live, onFolder, chosen }: { f: (typeof FOLDERS)[number]; i: number; fp: React.MutableRefObject<number>; live: boolean; onFolder: (k: FolderKey) => void; chosen: FolderKey | null }) {
  const root = useRef<THREE.Group>(null);
  const face = useRef<THREE.Group>(null);
  const hov = useRef(0);
  const [over, setOver] = useState(false);
  useCursor(over && live);
  const tex = useMemo(() => canvasTex(256, 346, (g, w, h) => paintFolder(g, w, h, f)), [f]);
  const angle = (1.5 - i) * 0.2;
  const x0 = (i - 1.5) * 0.185;
  useFrame((_, dt) => {
    const d = Math.min(dt, 0.05);
    // stagger: each folder starts rising a little after the one before
    const u = easeIO(Math.min(1, Math.max(0, (fp.current - i * 0.12) / 0.64)));
    const want = chosen === f.k ? 2.6 : (over && live && !chosen) ? 1 : 0;
    hov.current += (want - hov.current) * Math.min(1, d * (chosen === f.k ? 7 : 12));
    if (root.current) {
      root.current.visible = u > 0.001;
      root.current.position.set(x0 * u, -0.4 + 0.42 * u, -0.13 + i * 0.085);
      root.current.rotation.z = angle * u;
    }
    if (face.current) {
      face.current.position.y = FH / 2 + hov.current * 0.1;
      face.current.scale.setScalar(chosen && chosen !== f.k ? 0.94 : 1 + hov.current * 0.05);
    }
  });
  return (
    <group ref={root} visible={false}>
      <group
        ref={face}
        onPointerOver={(e) => { e.stopPropagation(); setOver(true); }}
        onPointerOut={() => setOver(false)}
        onClick={(e) => { if (!live) return; e.stopPropagation(); onFolder(f.k); }}
      >
        <mesh castShadow receiveShadow>
          <boxGeometry args={[FW, FH, FT]} />
          <meshStandardMaterial color={f.bg} roughness={0.7} />
        </mesh>
        <mesh position={[0, 0, FT / 2 + 0.001]}>
          <planeGeometry args={[FW, FH]} />
          <meshStandardMaterial map={tex} roughness={0.7} />
        </mesh>
        <mesh position={[-FW / 2 + 0.11, FH / 2 + 0.03, 0]} castShadow>
          <boxGeometry args={[0.2, 0.06, FT]} />
          <meshStandardMaterial color={f.bg} roughness={0.7} />
        </mesh>
      </group>
    </group>
  );
}

/** `out`: the storage box lifts out of the wardrobe, flies to the desk beside the laptop, then its lid opens. */
function Work3D({ out, live, onFolder, chosen }: { out: boolean; live: boolean; onFolder: (k: FolderKey) => void; chosen: FolderKey | null }) {
  const box = useRef<THREE.Group>(null);
  const prog = useRef(0);
  const wait = useRef(0);
  const lidRef = useRef(false);
  const fp = useRef(0); // how far the folders have risen out of the box
  const [open, setOpen] = useState(false);
  useFrame((_, dt) => {
    const d = Math.min(dt, 0.05);
    if (out) { wait.current = 0; prog.current = Math.min(1, prog.current + d / FLY_OUT); }
    else if (prog.current > 0) { wait.current += d; if (wait.current > FLY_WAIT) prog.current = Math.max(0, prog.current - d / FLY_BACK); }
    const want = out && prog.current >= 0.999;
    // the folders start rising a moment after the lid is open, and sink back before it closes
    fp.current = want ? Math.min(1.4, fp.current + d / 1.2 * (open ? 1 : 0)) : Math.max(0, fp.current - d / 0.5);
    if (want !== lidRef.current) { lidRef.current = want; setOpen(want); }
    const g = box.current;
    if (!g) return;
    const u = easeIO(prog.current), v = 1 - u;
    g.position.set(
      v * v * v * BOX_HOME.x + 3 * v * v * u * BOX_P1.x + 3 * v * u * u * BOX_P2.x + u * u * u * BOX_DESK.x,
      v * v * v * BOX_HOME.y + 3 * v * v * u * BOX_P1.y + 3 * v * u * u * BOX_P2.y + u * u * u * BOX_DESK.y,
      v * v * v * BOX_HOME.z + 3 * v * v * u * BOX_P1.z + 3 * v * u * u * BOX_P2.z + u * u * u * BOX_DESK.z,
    );
    const arc = Math.sin(Math.PI * u);
    g.rotation.set(arc * 0.18, arc * 0.7, arc * -0.2);
    g.scale.setScalar(1 + arc * 0.1 + u * 0.3);
  });
  const knit = useMemo(() => {
    const mk = (c: string, d: string) => new THREE.MeshStandardMaterial({ map: canvasTex(192, 144, (g, w, h) => paintKnit(g, w, h, c, d)), roughness: 1 });
    return [mk("#efe3cf", "#bba98a"), mk("#d9a441", "#8f6a1c"), mk("#8fae93", "#52755a"), mk("#a8433f", "#5e1f1d")];
  }, []);
  const weave = useMemo(() => {
    const t = canvasTex(256, 256, paintWeave);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 });
  }, []);
  const tag = useMemo(() => new THREE.MeshStandardMaterial({ map: canvasTex(240, 96, (g, w, h) => paintTag(g, w, h, "experiences")), roughness: 0.7 }), []);
  const dark = useMemo(() => new THREE.MeshStandardMaterial({ color: "#2b1f17", roughness: 0.9 }), []);
  let y = 0;
  const sweaters = [0, 1, 2, 3].map((i) => {
    const h = 0.2, el = <Soft key={i} s={[0.9, h, 0.7]} p={[((i * 5) % 3 - 1) * 0.02, y + h / 2, 0]} r={((i * 3) % 3 - 1) * 0.04} rad={0.07} m={knit[i]} />;
    y += h;
    return el;
  });
  return (
    <group>
      <group position={[-0.5, 0, 0.02]}>{sweaters}</group>
      <group ref={box} position={[0.5, 0, 0.03]}>
        {/* woven box, open at the top so the parts inside show once the lid is up */}
        <Box s={[0.94, 0.05, 0.74]} p={[0, 0.025, 0]} m={weave} />
        <Box s={[0.94, 0.4, 0.04]} p={[0, 0.2, 0.35]} m={weave} />
        <Box s={[0.94, 0.4, 0.04]} p={[0, 0.2, -0.35]} m={weave} />
        <Box s={[0.04, 0.4, 0.74]} p={[-0.45, 0.2, 0]} m={weave} />
        <Box s={[0.04, 0.4, 0.74]} p={[0.45, 0.2, 0]} m={weave} />
        {/* open rim around the top so the box reads as open once the lid is up */}
        <Box s={[0.96, 0.03, 0.05]} p={[0, 0.4, 0.355]} m={dark} />
        <Box s={[0.96, 0.03, 0.05]} p={[0, 0.4, -0.355]} m={dark} />
        <Box s={[0.05, 0.03, 0.76]} p={[-0.455, 0.4, 0]} m={dark} />
        <Box s={[0.05, 0.03, 0.76]} p={[0.455, 0.4, 0]} m={dark} />
        <Box s={[0.46, 0.17, 0.012]} p={[0, 0.2, 0.376]} m={tag} />
        <IoTParts />
        <group position={[0, 0.06, 0]}>
          {FOLDERS.map((f, i) => <Folder key={f.k} f={f} i={i} fp={fp} live={live && open} onFolder={onFolder} chosen={chosen} />)}
        </group>
        <Hinged open={open} pos={[0, 0.415, -0.37]} angle={2.15}>
          <Box s={[0.98, 0.09, 0.76]} p={[0, 0.045, 0.37]} c="#b98a5a" ro={0.55} />
          <Box s={[0.98, 0.03, 0.03]} p={[0, 0.045, 0.75]} m={dark} />
          <Box s={[0.84, 0.012, 0.62]} p={[0, 0.095, 0.37]} c="#caa070" ro={0.5} />
          <mesh position={[0, 0.12, 0.37]} rotation={[0, 0, Math.PI / 2]}><torusGeometry args={[0.05, 0.012, 8, 18, Math.PI]} /><meshStandardMaterial color="#8a6a48" roughness={0.6} /></mesh>
        </Hinged>
      </group>
    </group>
  );
}

/* ---- Contact: piles of letters and envelopes ---- */
function Contact3D() {
  const env = useMemo(() => [0, 1, 2, 3, 4].map((v) => {
    const t = canvasTex(320, 220, (g, w, h) => paintEnvelope(g, w, h, v));
    return [0, 1, 2, 3, 4, 5].map((i) => new THREE.MeshStandardMaterial(i === 2 ? { map: t, roughness: 0.85 } : { color: ["#f7f0e1", "#fbfaf6", "#dfeaf3", "#f6dfe4", "#d9b98a"][v], roughness: 0.85 }));
  }), []);
  const paper = useMemo(() => new THREE.MeshStandardMaterial({ color: "#fbf7ee", roughness: 0.95 }), []);
  const twine = useMemo(() => new THREE.MeshStandardMaterial({ color: "#c9a56a", roughness: 0.9 }), []);
  const pile = (n: number, x: number, z: number, seed: number) => {
    const els: React.ReactNode[] = [];
    for (let i = 0; i < n; i++) {
      const r = (((i * 37 + seed * 11) % 21) - 10) / 10;
      els.push(<Box key={i} s={[0.7, 0.016, 0.5]} p={[x + r * 0.03, 0.008 + i * 0.0165, z + (((i * 13 + seed) % 7) - 3) * 0.008]} r={[0, r * 0.22, 0]} m={env[(i + seed) % 5]} />);
    }
    return els;
  };
  return (
    <group>
      {pile(9, -0.52, 0.0, 1)}
      {/* second pile: letters under envelopes, tied with twine and a wax seal */}
      {[0, 1, 2, 3, 4].map((i) => <Box key={i} s={[0.6, 0.012, 0.74]} p={[0.42 + (i % 2) * 0.02, 0.006 + i * 0.013, -0.02]} r={[0, ((i * 29) % 11 - 5) * 0.02, 0]} m={paper} />)}
      {pile(6, 0.42, -0.02, 3).map((e, i) => <group key={i} position={[0, 0.065, 0]}>{e}</group>)}
      <Box s={[0.035, 0.2, 0.8]} p={[0.42, 0.115, -0.02]} m={twine} />
      <Box s={[0.74, 0.2, 0.03]} p={[0.42, 0.115, -0.02]} m={twine} />
      <Cyl r={0.05} h={0.02} p={[0.42, 0.225, -0.02]} c="#b3202c" ro={0.35} />
      {/* a few loose envelopes fanned in front */}
      <Box s={[0.62, 0.014, 0.44]} p={[-0.08, 0.007, 0.36]} r={[0, 0.35, 0]} m={env[2]} />
      <Box s={[0.62, 0.014, 0.44]} p={[0.02, 0.021, 0.38]} r={[0, 0.05, 0]} m={env[3]} />
      <Box s={[0.62, 0.014, 0.44]} p={[0.1, 0.035, 0.36]} r={[0, -0.28, 0]} m={env[1]} />
    </group>
  );
}

/* ---------- the whole wardrobe ---------- */
const X0 = -3.3, X1 = 5.5, TW = X1 - X0, CX = (X0 + X1) / 2;

export default function Wardrobe({ intro, active, hover, setHover, onPick, skillsOut, onSkillsLid, workOut, workLive, onFolder, chosenFolder }: {
  intro: React.MutableRefObject<IntroState>; active: boolean; hover: SectionKey | null;
  setHover: (k: SectionKey | null) => void; onPick: (k: SectionKey) => void;
  skillsOut: boolean; onSkillsLid: (v: boolean) => void; workOut: boolean; workLive: boolean; onFolder: (k: FolderKey) => void; chosenFolder: FolderKey | null;
}) {
  const shared = { active, hover, setHover, onPick };

  return (
    <group>
      {/* three closed doors: a pair either side of the one that opens */}
      <ClosedDoor x={-2.2} knob="right" />
      <ClosedDoor x={2.2} knob="right" />
      <ClosedDoor x={4.4} knob="left" />

      {/* the open section: carcass, raised floor, front rail */}
      <Box s={[W, H, 0.08]} p={[0, H / 2, -D / 2 + 0.04]} c={WOOD_DARK} ro={0.8} />
      <Box s={[0.08, H, D]} p={[-W / 2 + 0.04, H / 2, 0]} c="#5a3722" ro={0.8} />
      <Box s={[0.08, H, D]} p={[W / 2 - 0.04, H / 2, 0]} c="#5a3722" ro={0.8} />
      <Box s={[W, 0.1, D]} p={[0, H - 0.05, 0]} c={WOOD_TRIM} />
      <Box s={[W - 0.16, 0.1, D - 0.08]} p={[0, 0.35, 0]} c="#b98a5a" ro={0.6} />
      <Box s={[W, 0.35, 0.1]} p={[0, 0.175, D / 2 - 0.05]} c="#4a2b18" ro={0.7} />
      <Box s={[W, 0.03, 0.11]} p={[0, 0.35, D / 2 - 0.05]} c={GOLD} ro={0.3} />
      <Box s={[0.12, H, 0.12]} p={[-W / 2 + 0.06, H / 2, D / 2 - 0.06]} c={WOOD_TRIM} />
      <Box s={[0.12, H, 0.12]} p={[W / 2 - 0.06, H / 2, D / 2 - 0.06]} c={WOOD_TRIM} />
      {[1.5, 2.75, 4.0].map((y) => (
        <group key={y}>
          <Box s={[W - 0.16, 0.08, D - 0.08]} p={[0, y, 0]} c={OAK} ro={0.55} />
          <Box s={[W - 0.16, 0.025, 0.03]} p={[0, y + 0.045, D / 2 - 0.05]} c={GOLD} ro={0.3} />
        </group>
      ))}
      {/* warm strip light under the top board */}
      <mesh position={[0, H - 0.32, D / 2 - 0.3]}>
        <boxGeometry args={[W - 0.3, 0.03, 0.06]} />
        <meshBasicMaterial color="#fff1cf" />
      </mesh>

      {/* the door that opens; the student ID card is stuck to the top of its mirror */}
      <Door intro={intro}>
        <Item k="about" pos={[-W / 2, 4.6, -0.02]} rot={[0, Math.PI, 0]} {...shared}><About3D /></Item>
      </Door>

      {/* frieze, crown molding, cap and end stiles */}
      <Box s={[TW + 0.3, 0.2, D + 0.12]} p={[CX, H - 0.1, 0.02]} c={WOOD} ro={0.55} />
      <Box s={[TW + 0.5, 0.3, D + 0.3]} p={[CX, H + 0.15, 0.05]} c={WOOD_TRIM} ro={0.55} />
      <Box s={[TW + 0.75, 0.1, D + 0.5]} p={[CX, H + 0.35, 0.08]} c="#52301b" ro={0.55} />
      <Box s={[TW + 0.52, 0.03, 0.02]} p={[CX, H + 0.15, 1.06]} c={GOLD} ro={0.3} />
      <Box s={[0.22, H, D + 0.12]} p={[X0 - 0.05, H / 2, 0.02]} c={WOOD_TRIM} ro={0.55} />
      <Box s={[0.22, H, D + 0.12]} p={[X1 + 0.05, H / 2, 0.02]} c={WOOD_TRIM} ro={0.55} />

      <group position={[0, 4.04, 0.05]} scale={0.8}><MusicBox active={active} /></group>
      <Item k="skills" pos={[0, 2.79, 0.1]} {...shared}><Skills3D out={skillsOut} onLid={onSkillsLid} /></Item>
      <Item k="work" pos={[0, 1.54, 0.05]} {...shared}><Work3D out={workOut} live={workLive} onFolder={onFolder} chosen={chosenFolder} /></Item>
      <Item k="contact" pos={[0, 0.4, 0.05]} {...shared}><Contact3D /></Item>
    </group>
  );
}