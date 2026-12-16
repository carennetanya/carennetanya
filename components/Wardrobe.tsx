"use client";

import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import {
  canvasTex, paintFolder, paintIdCard, paintPaper, paintSkillsCard, paintWardrobeDoor, paintWardrobeMirror,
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
function Item({ k, pos, active, hover, setHover, onPick, children }: {
  k: SectionKey; pos: V3; active: boolean; hover: SectionKey | null;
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

function Door({ intro }: { intro: React.MutableRefObject<IntroState> }) {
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
    </group>
  );
}

/* ---------- the four objects ---------- */
function About3D() {
  const sway = useRef<THREE.Group>(null);
  const mats = useMemo(
    () => faceMats(canvasTex(496, 656, paintIdCard), "#fbfaf6", 4, 0.5),
    [],
  );
  useFrame(({ clock }) => { if (sway.current) sway.current.rotation.z = Math.sin(clock.elapsedTime / 0.9) * 0.04; });
  return (
    <group ref={sway}>
      <Box s={[0.09, 0.28, 0.02]} p={[0, -0.14, 0]} c="#f2c14e" />
      <Box s={[0.1, 0.1, 0.04]} p={[0, -0.3, 0]} c="#888888" ro={0.3} />
      <Box s={[0.62, 0.82, 0.025]} p={[0, -0.73, 0]} m={mats} />
    </group>
  );
}

function Skills3D() {
  const vinyl = useRef<THREE.Group>(null);
  const card = useMemo(() => faceMats(canvasTex(512, 300, paintSkillsCard), "#c6f432", 4, 0.6), []);
  useFrame((_, dt) => { if (vinyl.current) vinyl.current.rotation.y -= dt * 1.4; });
  return (
    <group>
      <Box s={[1.5, 0.16, 0.95]} p={[0, 0.08, 0]} c="#262b38" ro={0.5} />
      <Box s={[1.5, 0.04, 0.95]} p={[0, 0.17, 0]} c="#3a4152" ro={0.4} />
      <group ref={vinyl} position={[-0.32, 0.22, 0.02]}>
        <Cyl r={0.32} h={0.03} p={[0, 0, 0]} c="#0d0f16" ro={0.3} />
        <Cyl r={0.1} h={0.035} p={[0, 0.002, 0]} c="#e8504a" />
        <Box s={[0.04, 0.036, 0.08]} p={[0.2, 0.004, 0]} c="#ffffff" />
      </group>
      <group position={[0.5, 0.24, -0.3]} rotation={[0, 0.55, 0]}>
        <Box s={[0.04, 0.03, 0.6]} p={[0, 0, 0.28]} c="#cfd5e3" ro={0.3} />
        <Cyl r={0.05} h={0.06} p={[0, 0, 0]} c="#cfd5e3" ro={0.3} />
      </group>
      <Cyl r={0.04} h={0.05} p={[0.62, 0.22, 0.3]} c="#8b93a7" />
      <Cyl r={0.04} h={0.05} p={[0.62, 0.22, 0.12]} c="#8b93a7" />
      <Box s={[0.95, 0.56, 0.03]} p={[0.38, 0.82, -0.36]} r={[-0.08, 0, -0.05]} m={card} />
    </group>
  );
}

function Folder({ bg, fg, text, size, p, rz, w, h, tabx }: {
  bg: string; fg: string; text: string; size: number; p: V3; rz: number; w: number; h: number; tabx: number;
}) {
  const mats = useMemo(
    () => faceMats(canvasTex(512, Math.round((512 * h) / w), (g, cw, ch) => paintFolder(g, cw, ch, bg, fg, text, size)), bg, 4, 0.55),
    [bg, fg, text, size, w, h],
  );
  return (
    <group position={[p[0], h / 2 + 0.03, p[2]]} rotation={[-0.1, 0, rz]}>
      <Box s={[w, h, 0.045]} m={mats} />
      <Box s={[w * 0.38, 0.1, 0.045]} p={[tabx * w, h / 2 + 0.05, 0]} c={bg} ro={0.55} />
    </group>
  );
}
function Work3D() {
  return (
    <group>
      <Folder bg="#14182b" fg="#d9281f" text="VIDEO" size={88} p={[-0.5, 0, -0.2]} rz={0.16} w={0.85} h={0.82} tabx={-0.28} />
      <Folder bg="#1f3fe0" fg="#c6f432" text="PHOTO|GRAPH" size={78} p={[0.5, 0, -0.14]} rz={-0.12} w={0.85} h={0.78} tabx={0.28} />
      <Folder bg="#c6f432" fg="#1f3fe0" text="DESIGN" size={84} p={[0, 0, 0.18]} rz={0.04} w={1.05} h={0.7} tabx={-0.28} />
    </group>
  );
}

function Contact3D() {
  const paper = useMemo(() => faceMats(canvasTex(300, 340, paintPaper), "#ffffff", 4, 0.9), []);
  const keys = useMemo(() => {
    const out: V3[] = [];
    for (let r = 0; r < 3; r++) for (let i = 0; i < 11 - r; i++) out.push([-0.5 + r * 0.05 + i * 0.1, 0.39 + r * 0.01, 0.2 - r * 0.1]);
    return out;
  }, []);
  return (
    <group>
      <Box s={[1.35, 0.3, 0.8]} p={[0, 0.15, 0]} c="#e9e4d6" ro={0.5} />
      <Box s={[1.25, 0.08, 0.6]} p={[0, 0.33, 0.02]} c="#d8d2c0" ro={0.5} />
      {keys.map((k, i) => <Cyl key={i} r={0.035} h={0.035} p={k} c="#14182b" ro={0.4} />)}
      <Cyl r={0.07} h={1.3} p={[0, 0.42, -0.32]} rot={[0, 0, Math.PI / 2]} c="#2a2d38" />
      <Cyl r={0.09} h={0.05} p={[-0.68, 0.42, -0.32]} rot={[0, 0, Math.PI / 2]} c="#14182b" />
      <Cyl r={0.09} h={0.05} p={[0.68, 0.42, -0.32]} rot={[0, 0, Math.PI / 2]} c="#14182b" />
      <Box s={[0.7, 0.56, 0.01]} p={[0, 0.72, -0.36]} r={[-0.1, 0, 0]} m={paper} />
    </group>
  );
}

/* ---------- the whole wardrobe ---------- */
const X0 = -3.3, X1 = 5.5, TW = X1 - X0, CX = (X0 + X1) / 2;

export default function Wardrobe({ intro, active, hover, setHover, onPick }: {
  intro: React.MutableRefObject<IntroState>; active: boolean; hover: SectionKey | null;
  setHover: (k: SectionKey | null) => void; onPick: (k: SectionKey) => void;
}) {
  const shared = { active, hover, setHover, onPick };
  const books: [number, number, string][] = [
    [0.14, 0.78, "#f2c14e"], [0.12, 0.62, "#e8504a"], [0.17, 0.86, "#f7f3ea"],
    [0.12, 0.7, "#27b5c9"], [0.15, 0.8, "#c6f432"], [0.13, 0.58, "#1f3fe0"],
  ];
  let bx = 0.12;
  const bookEls = books.map(([w, h, c], i) => {
    const x = bx + w / 2;
    bx += w + 0.015;
    return <Box key={i} s={[w, h, 0.6]} p={[x, 4.04 + h / 2, -0.15]} c={c} ro={0.8} />;
  });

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
      {bookEls}
      <Door intro={intro} />

      {/* frieze, crown molding, cap and end stiles */}
      <Box s={[TW + 0.3, 0.2, D + 0.12]} p={[CX, H - 0.1, 0.02]} c={WOOD} ro={0.55} />
      <Box s={[TW + 0.5, 0.3, D + 0.3]} p={[CX, H + 0.15, 0.05]} c={WOOD_TRIM} ro={0.55} />
      <Box s={[TW + 0.75, 0.1, D + 0.5]} p={[CX, H + 0.35, 0.08]} c="#52301b" ro={0.55} />
      <Box s={[TW + 0.52, 0.03, 0.02]} p={[CX, H + 0.15, 1.06]} c={GOLD} ro={0.3} />
      <Box s={[0.22, H, D + 0.12]} p={[X0 - 0.05, H / 2, 0.02]} c={WOOD_TRIM} ro={0.55} />
      <Box s={[0.22, H, D + 0.12]} p={[X1 + 0.05, H / 2, 0.02]} c={WOOD_TRIM} ro={0.55} />

      <Item k="about" pos={[-0.45, 5.3, 0.15]} {...shared}><About3D /></Item>
      <Item k="skills" pos={[0, 2.79, 0.1]} {...shared}><Skills3D /></Item>
      <Item k="work" pos={[0, 1.54, 0.05]} {...shared}><Work3D /></Item>
      <Item k="contact" pos={[0, 0.44, 0.05]} {...shared}><Contact3D /></Item>
    </group>
  );
}