"use client";

import { useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { RoundedBox, useCursor } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { Box, Cyl } from "./Wardrobe";
import { bulbK, lampK, type EnvRef } from "@/lib/types";
import { SKILL_CARDS, LEVEL } from "@/lib/skills";
import { canvasTex, paintBrickNight, paintGlow, paintPoster, paintQuilt, paintRug, paintWallpaper, paintWood, tile } from "@/lib/draw";
import { useWorld } from "./world";

type V3 = [number, number, number];

/*
 * A cutaway bedroom around the wardrobe: back wall at z = -0.9 (the wardrobe stands against it),
 * open to the camera on the front and top. Floor, walls and furniture are all real geometry
 * that casts and receives shadows.
 */
const WALL_Z = -0.9;
const ROOM_X0 = -24, ROOM_X1 = 26;
const ROOM_W = ROOM_X1 - ROOM_X0, ROOM_CX = (ROOM_X0 + ROOM_X1) / 2;
const WALL_H = 14;
const DEPTH = 24;            // the room runs from the street wall (z=-1) to z=23
const WIN = { x: 9.6, y: 6.0, w: 3.0, h: 3.7 }; // the opening cut through the wall

function Soft({ s, p, c, r = 0.12, ro = 0.85, m, rot }: {
  s: V3; p: V3; c?: string; r?: number; ro?: number; m?: THREE.Material | THREE.Material[]; rot?: V3;
}) {
  return (
    <RoundedBox args={s} radius={r} smoothness={4} position={p} rotation={rot} castShadow receiveShadow material={m}>
      {!m && <meshStandardMaterial color={c} roughness={ro} />}
    </RoundedBox>
  );
}

function Sphere({ r, p, c, ro = 0.8, sc = [1, 1, 1] }: { r: number; p: V3; c: string; ro?: number; sc?: V3 }) {
  return (
    <mesh position={p} scale={sc} castShadow>
      <sphereGeometry args={[r, 20, 16]} />
      <meshStandardMaterial color={c} roughness={ro} />
    </mesh>
  );
}

function FairyLights({ env }: { env: EnvRef }) {
  const { curve, bulbs } = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    const bulbs: V3[] = [];
    const N = 140, swags = 7, x0 = -22, x1 = 24;
    for (let i = 0; i <= N; i++) {
      const x = x0 + ((x1 - x0) * i) / N;
      const u = (i / N) * swags;
      const y = 6.75 - 0.65 * Math.sin(Math.PI * (u % 1));
      pts.push(new THREE.Vector3(x, y, WALL_Z + 0.12));
      if (i % 3 === 1) bulbs.push([x, y - 0.08, WALL_Z + 0.12]);
    }
    return { curve: new THREE.CatmullRomCurve3(pts), bulbs };
  }, []);
  // shared materials, dimmed together by the lighting state; Christmas mode recolours them
  const mats = useMemo(() => ({
    wire: new THREE.MeshBasicMaterial({ color: "#000000" }),
    a: new THREE.MeshBasicMaterial({ color: "#000000" }),
    b: new THREE.MeshBasicMaterial({ color: "#000000" }),
    c: new THREE.MeshBasicMaterial({ color: "#000000" }),
  }), []);
  const col = useMemo(() => ({ t: new THREE.Color() }), []);
  useFrame(() => {
    const e = env.current;
    const k = bulbK(e);
    mats.wire.color.set(e.xmas > 0.5 ? "#1f5a33" : "#5a4f66").multiplyScalar(Math.max(k, e.day * 0.6));
    const pick = (m: THREE.MeshBasicMaterial, plain: string, xm: string) => m.color.set(plain).lerp(col.t.set(xm), e.xmas).multiplyScalar(k);
    pick(mats.a, "#ffd2a1", "#4bff8a");
    pick(mats.b, "#fff0b8", "#ff4b55");
    pick(mats.c, "#fff0b8", "#ffd24a");
  });
  return (
    <group>
      <mesh material={mats.wire}>
        <tubeGeometry args={[curve, 400, 0.012, 5, false]} />
      </mesh>
      {bulbs.map((b, i) => (
        <mesh key={i} position={b} material={i % 4 === 0 ? mats.a : i % 4 === 2 ? mats.c : mats.b}>
          <sphereGeometry args={[0.075, 10, 8]} />
        </mesh>
      ))}
    </group>
  );
}

function Bed() {
  const quilt = useMemo(() => {
    const t = canvasTex(512, 512, paintQuilt);
    const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 });
    return m;
  }, []);
  const x = -8.1;
  return (
    <group position={[x, 0, 0]}>
      {/* frame, legs, headboard */}
      <Box s={[3.7, 0.5, 6.7]} p={[0, 0.5, 2.55]} c="#d9b48a" ro={0.65} />
      <Box s={[4.0, 2.6, 0.22]} p={[0, 1.5, WALL_Z + 0.2]} c="#cda477" ro={0.65} />
      <Soft s={[4.0, 0.34, 0.3]} p={[0, 2.9, WALL_Z + 0.2]} c="#cda477" r={0.1} ro={0.65} />
      {([[-1.75, 0.2], [1.75, 0.2], [-1.75, 5.7], [1.75, 5.7]] as [number, number][]).map(([lx, lz], i) => (
        <Box key={i} s={[0.2, 0.3, 0.2]} p={[lx, 0.15, lz]} c="#b88f64" />
      ))}
      {/* mattress, quilt, pillows */}
      <Soft s={[3.45, 0.5, 6.3]} p={[0, 0.98, 2.6]} c="#fbf8f2" r={0.16} />
      <Soft s={[3.52, 0.26, 4.4]} p={[0, 1.34, 3.75]} m={quilt} r={0.12} />
      <Soft s={[1.4, 0.42, 0.95]} p={[-0.85, 1.42, 0.45]} c="#ffffff" r={0.18} rot={[-0.12, 0.06, 0]} />
      <Soft s={[1.4, 0.42, 0.95]} p={[0.85, 1.42, 0.5]} c="#f6c9d0" r={0.18} rot={[-0.12, -0.05, 0]} />
      <Soft s={[0.95, 0.36, 0.7]} p={[0.1, 1.68, 0.95]} c="#c6f432" r={0.16} rot={[-0.5, 0.2, 0.05]} />
      {/* folded blanket at the foot */}
      <Soft s={[3.56, 0.3, 1.0]} p={[0, 1.52, 5.2]} c="#1f3fe0" r={0.14} />
      {/* plush bear */}
      <group position={[1.1, 1.75, 2.3]} rotation={[0, -0.5, 0]}>
        <Sphere r={0.34} p={[0, 0.3, 0]} c="#e2b98d" sc={[1, 1.1, 0.9]} />
        <Sphere r={0.24} p={[0, 0.85, 0]} c="#e2b98d" />
        <Sphere r={0.09} p={[-0.2, 1.05, 0]} c="#e2b98d" />
        <Sphere r={0.09} p={[0.2, 1.05, 0]} c="#e2b98d" />
        <Sphere r={0.1} p={[0, 0.8, 0.2]} c="#f4dcc0" />
        <Sphere r={0.035} p={[-0.09, 0.9, 0.21]} c="#14182b" />
        <Sphere r={0.035} p={[0.09, 0.9, 0.21]} c="#14182b" />
      </group>
    </group>
  );
}

/** Makes the lamp parts inside it clickable: pointer cursor on hover, and a click flips the switch. */
function Tap({ onToggle, children, hit }: { onToggle: () => void; children: React.ReactNode; hit?: { size: [number, number, number]; pos: [number, number, number] } }) {
  const [hover, setHover] = useState(false);
  useCursor(hover);
  return (
    <group
      onPointerOver={(e) => { e.stopPropagation(); setHover(true); }}
      onPointerOut={() => setHover(false)}
      onClick={(e) => { e.stopPropagation(); onToggle(); }}
    >
      {children}
      {hit && (
        <mesh position={hit.pos}><boxGeometry args={hit.size} /><meshBasicMaterial transparent opacity={0} depthWrite={false} /></mesh>
      )}
    </group>
  );
}

function Nightstand({ env, onToggle }: { env: EnvRef; onToggle: () => void }) {
  const shade = useRef<THREE.MeshStandardMaterial>(null);
  const light = useRef<THREE.PointLight>(null);
  useFrame(() => {
    const e = env.current, k = e.ln * (1 - 0.95 * e.sun);
    if (shade.current) shade.current.emissiveIntensity = 0.9 * k;
    if (light.current) light.current.intensity = 5 * k;
  });
  return (
    <group position={[-4.75, 0, -0.35]}>
      <Box s={[1.15, 1.5, 1.0]} p={[0, 0.75, 0]} c="#ebd5b8" ro={0.6} />
      <Box s={[1.05, 0.5, 0.04]} p={[0, 1.15, 0.51]} c="#d9bd9a" ro={0.6} />
      <Box s={[1.05, 0.5, 0.04]} p={[0, 0.5, 0.51]} c="#d9bd9a" ro={0.6} />
      <Sphere r={0.05} p={[0, 1.15, 0.56]} c="#8a6a48" />
      <Sphere r={0.05} p={[0, 0.5, 0.56]} c="#8a6a48" />
      {/* lamp */}
      <Tap onToggle={onToggle} hit={{ size: [0.9, 1.3, 0.9], pos: [0, 2.0, 0.05] }}>
        <Cyl r={0.18} h={0.08} p={[0, 1.54, 0.05]} c="#f2c14e" />
        <Cyl r={0.035} h={0.55} p={[0, 1.85, 0.05]} c="#f2c14e" />
        <mesh position={[0, 2.35, 0.05]}>
          <cylinderGeometry args={[0.24, 0.4, 0.5, 24, 1, true]} />
          <meshStandardMaterial ref={shade} color="#ffe7bd" emissive="#ffd08a" emissiveIntensity={0} side={THREE.DoubleSide} />
        </mesh>
      </Tap>
      <pointLight ref={light} position={[0, 2.3, 0.2]} intensity={0} distance={7} decay={1.6} color="#ffd9a0" />
      {/* alarm clock + book */}
      <Box s={[0.4, 0.26, 0.18]} p={[0.35, 1.66, 0.2]} c="#e8504a" />
      <Box s={[0.5, 0.1, 0.36]} p={[-0.3, 1.59, 0.25]} c="#27b5c9" />
    </group>
  );
}

/** A dark code editor with a few lines of syntax-coloured code, shown on the laptop screen. */
function paintCode(g: CanvasRenderingContext2D, w: number, h: number) {
  g.fillStyle = "#12172b"; g.fillRect(0, 0, w, h);
  g.fillStyle = "#1c2340"; g.fillRect(0, 0, w, 26);
  ["#ff5f57", "#febc2e", "#28c840"].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(16 + i * 18, 13, 5, 0, Math.PI * 2); g.fill(); });
  g.fillStyle = "#8d97c4"; g.font = "13px 'Space Mono',monospace"; g.textAlign = "left"; g.textBaseline = "middle";
  g.fillText("sensor.ino", 84, 14);
  g.fillStyle = "#171d36"; g.fillRect(0, 26, 38, h - 26);
  const K = "#ff7ab6", F = "#7ee0ff", S = "#c6f432", N = "#ffb86b", C = "#5f6a9a", T = "#e6e9ff";
  const code: [string, string][][] = [
    [["#include ", K], ["<WiFi.h>", S]],
    [["const int ", K], ["trigPin", T], [" = ", T], ["5", N], [";", T]],
    [["", T]],
    [["void ", K], ["setup", F], ["() {", T]],
    [["  Serial.", T], ["begin", F], ["(", T], ["115200", N], [");", T]],
    [["  pinMode", F], ["(trigPin, OUTPUT);", T]],
    [["  WiFi.", T], ["begin", F], ["(ssid, pass);", T]],
    [["}", T]],
    [["", T]],
    [["void ", K], ["loop", F], ["() {", T]],
    [["  // read distance", C]],
    [["  float ", K], ["cm = ", T], ["readSonar", F], ["();", T]],
    [["  if ", K], ["(cm < ", T], ["30", N], [") {", T]],
    [["    mqtt.", T], ["publish", F], ["(", T], ['"home/door"', S], [");", T]],
    [["  }", T]],
    [["  delay", F], ["(", T], ["200", N], [");", T]],
    [["}", T]],
  ];
  g.font = "13px 'Space Mono',monospace";
  code.forEach((line, i) => {
    const y = 44 + i * 16.5;
    g.fillStyle = "#4a5382"; g.textAlign = "right"; g.fillText(String(i + 1), 30, y);
    g.textAlign = "left";
    let x = 48;
    line.forEach(([t, c]) => { g.fillStyle = c; g.fillText(t, x, y); x += g.measureText(t).width; });
  });
  g.fillStyle = "#c6f432"; g.fillRect(48 + 8, 44 + 16 * 16.5 - 8, 8, 15);
}

/** A black gooseneck desk lamp with a dome shade, a glowing bulb and a push button on its base. */
function DeskLamp({ on, onToggle }: { on: boolean; onToggle: () => void }) {
  const [hover, setHover] = useState(false);
  useCursor(hover);
  const k = useRef(0);
  const inner = useRef<THREE.MeshStandardMaterial>(null);
  const bulb = useRef<THREE.MeshBasicMaterial>(null);
  const btn = useRef<THREE.MeshStandardMaterial>(null);
  const light = useRef<THREE.PointLight>(null);
  const pool = useRef<THREE.MeshBasicMaterial>(null);
  const poolTex = useMemo(() => canvasTex(256, 256, paintGlow), []);
  const neck = useMemo(() => new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.1, 0), new THREE.Vector3(-0.02, 0.45, 0), new THREE.Vector3(-0.2, 0.82, 0),
    new THREE.Vector3(-0.16, 1.12, 0), new THREE.Vector3(0.02, 1.27, 0),
  ]), []);
  useFrame((_, dt) => {
    k.current += ((on ? 1 : 0) - k.current) * Math.min(1, dt * 7);
    const v = k.current;
    if (inner.current) inner.current.emissiveIntensity = 0.05 + 1.5 * v;
    if (bulb.current) bulb.current.color.setRGB(0.35 + 0.65 * v, 0.3 + 0.62 * v, 0.2 + 0.3 * v);
    if (btn.current) btn.current.emissiveIntensity = (hover ? 1.4 : 0.8) * (on ? 1 : 0.55);
    if (light.current) light.current.intensity = 9 * v;
    if (pool.current) pool.current.opacity = 0.55 * v;
  });
  const black = { color: "#15161c", roughness: 0.38, metalness: 0.35 } as const;
  return (
    <group
      position={[-1.5, 2.57, -0.15]}
      rotation={[0, -0.35, 0]}
      scale={0.72}
      onPointerOver={(e) => { e.stopPropagation(); setHover(true); }}
      onPointerOut={() => setHover(false)}
      onClick={(e) => { e.stopPropagation(); onToggle(); }}
    >
      {/* base: a low round disc with a bevelled top */}
      <mesh castShadow receiveShadow position={[0, 0.035, 0]}>
        <cylinderGeometry args={[0.23, 0.27, 0.07, 40]} />
        <meshStandardMaterial {...black} />
      </mesh>
      <mesh position={[0, 0.075, 0]}><cylinderGeometry args={[0.07, 0.1, 0.05, 24]} /><meshStandardMaterial {...black} /></mesh>
      {/* the push button on the front of the base */}
      <group position={[0.02, 0.05, 0.255]} rotation={[Math.PI / 2 - 0.25, 0, 0]}>
        <mesh><cylinderGeometry args={[0.06, 0.06, 0.03, 24]} /><meshStandardMaterial color="#2a2c36" roughness={0.4} metalness={0.5} /></mesh>
        <mesh position={[0, 0.02, 0]}>
          <cylinderGeometry args={[0.045, 0.045, 0.025, 24]} />
          <meshStandardMaterial ref={btn} color={on ? "#5aff9a" : "#ff5a4d"} emissive={on ? "#5aff9a" : "#ff5a4d"} emissiveIntensity={0.8} toneMapped={false} />
        </mesh>
      </group>
      {/* gooseneck */}
      <mesh castShadow><tubeGeometry args={[neck, 40, 0.028, 10, false]} /><meshStandardMaterial {...black} /></mesh>
      <mesh position={[0, 0.12, 0]}><sphereGeometry args={[0.045, 16, 12]} /><meshStandardMaterial {...black} /></mesh>
      {/* swivel joint, then the head: a dome shade on a short barrel */}
      <group position={[0.02, 1.27, 0]}>
        <mesh><sphereGeometry args={[0.05, 16, 12]} /><meshStandardMaterial {...black} /></mesh>
        <group rotation={[0, 0, 1.15]} position={[0.02, 0.02, 0]}>
          <mesh position={[0, 0.3, 0]} castShadow><cylinderGeometry args={[0.1, 0.1, 0.26, 28]} /><meshStandardMaterial {...black} /></mesh>
          <mesh castShadow>
            <sphereGeometry args={[0.31, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial {...black} side={THREE.DoubleSide} />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.31, 0.012, 10, 40]} /><meshStandardMaterial {...black} /></mesh>
          {/* inside of the shade glows orange */}
          <mesh scale={[0.955, 0.955, 0.955]}>
            <sphereGeometry args={[0.31, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial ref={inner} color="#6b3b12" emissive="#ff9a2e" emissiveIntensity={0.05} side={THREE.BackSide} />
          </mesh>
          <mesh position={[0, -0.01, 0]}><sphereGeometry args={[0.105, 20, 14]} /><meshBasicMaterial ref={bulb} color="#6b5a3a" toneMapped={false} /></mesh>
          <pointLight ref={light} position={[0, -0.12, 0]} intensity={0} distance={7} decay={1.5} color="#ffc27a" />
        </group>
      </group>
      {/* the warm pool of light on the desk, and an invisible larger hit area for easy tapping */}
      <mesh position={[0.9, 0.012, 0.1]} rotation={[-Math.PI / 2, 0, 0]} raycast={() => null}>
        <planeGeometry args={[3.4, 2.4]} />
        <meshBasicMaterial ref={pool} map={poolTex} transparent opacity={0} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0.65, 0]}><boxGeometry args={[0.9, 1.5, 0.9]} /><meshBasicMaterial transparent opacity={0} depthWrite={false} /></mesh>
    </group>
  );
}

/** What the laptop shows once the flash drive is in: a little terminal, then the skills cards with bars that fill up. */
function paintSkillsScreen(g: CanvasRenderingContext2D, w: number, h: number, p: number) {
  const ease = (t: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);
  g.fillStyle = "#0e1325"; g.fillRect(0, 0, w, h);
  g.fillStyle = "#1c2340"; g.fillRect(0, 0, w, 44);
  ["#ff5f57", "#febc2e", "#28c840"].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(28 + i * 28, 22, 8, 0, Math.PI * 2); g.fill(); });
  g.fillStyle = "#9aa5d4"; g.font = "600 20px 'Space Mono',monospace"; g.textAlign = "left"; g.textBaseline = "middle";
  g.fillText("E:\\SKILLS  ·  USB drive", 130, 23);
  const lines = ["$ mount /dev/flashdrive", "> reading skills.json ...  ok", "> 3 categories found"];
  const typed = Math.floor(ease(p / 0.3) * lines.join("").length);
  let left = typed, y = 84;
  g.font = "600 24px 'Space Mono',monospace";
  lines.forEach((ln, i) => {
    const t = ln.slice(0, Math.max(0, left)); left -= ln.length;
    g.fillStyle = i === 0 ? "#c6f432" : "#7ee0ff"; g.fillText(t, 40, y); y += 34;
  });
  const cw = (w - 80 - 48) / 3, top = 214, ch = h - top - 64;
  const fill: Record<string, [string, string, string]> = { lime: ["#c6f432", "#14182b", "#14182b"], "": ["#fbf8f0", "#14182b", "#1f3fe0"], blue: ["#1f3fe0", "#ffffff", "#c6f432"] };
  SKILL_CARDS.forEach((c, i) => {
    const a = ease((p - 0.3 - i * 0.08) / 0.25);
    if (a <= 0) return;
    const x = 40 + i * (cw + 24), yy = top + (1 - a) * 40;
    const [bg, fg, acc] = fill[c.cls];
    g.save(); g.globalAlpha = a;
    g.fillStyle = bg; g.beginPath(); g.roundRect(x, yy, cw, ch, 16); g.fill();
    g.fillStyle = fg; g.globalAlpha = a * 0.7; g.font = "700 18px 'Space Mono',monospace"; g.fillText(c.eyebrow.toUpperCase(), x + 22, yy + 36);
    g.globalAlpha = a; g.font = "400 46px 'Rozha One',serif"; g.fillText(c.title, x + 22, yy + 92);
    c.rows.forEach(([name, lv], r) => {
      const ry = yy + 146 + r * 84;
      g.fillStyle = fg; g.globalAlpha = a; g.font = "600 21px 'DM Sans',sans-serif"; g.textAlign = "left"; g.fillText(name, x + 22, ry);
      g.globalAlpha = a * 0.18; g.fillRect(x + 22, ry + 14, cw - 44, 12);
      g.globalAlpha = a; g.fillStyle = acc;
      const f = ease((p - 0.55 - i * 0.05 - r * 0.05) / 0.3);
      g.fillRect(x + 22, ry + 14, (cw - 44) * LEVEL[lv] * f, 12);
      g.fillStyle = fg; g.globalAlpha = a * 0.6; g.font = "700 13px 'Space Mono',monospace"; g.textAlign = "right"; g.fillText(lv, x + cw - 22, ry + 46);
      g.textAlign = "left";
    });
    g.restore();
  });
  g.fillStyle = "#6d78a8"; g.globalAlpha = 1; g.font = "600 16px 'Space Mono',monospace"; g.textAlign = "left";
  g.fillText("sample skills · edit lib/skills.ts", 40, h - 26);
}

const DRIVE_HOVER = new THREE.Vector3(1.15, 3.15, -0.2);
const DRIVE_START = new THREE.Vector3(0.9, 2.62, 0.38);
const DRIVE_PLUG = new THREE.Vector3(0.16, 2.62, 0.38);

/** A USB flash drive that rises out of the open jewelry box, and on a tap flies to the laptop and plugs in. */
function FlashDrive({ landed, go, onClick, onPlugged }: { landed: boolean; go: boolean; onClick: () => void; onPlugged: () => void }) {
  const g = useRef<THREE.Group>(null);
  const led = useRef<THREE.MeshBasicMaterial>(null);
  const glow = useRef<THREE.PointLight>(null);
  const st = useRef({ rise: 0, tg: 0, done: false });
  const [hover, setHover] = useState(false);
  useCursor(hover && landed && !go);
  useFrame((state, dt) => {
    const d = Math.min(dt, 0.05), q = st.current, grp = g.current;
    if (!grp) return;
    q.rise = Math.min(1, Math.max(0, q.rise + (landed ? d / 0.9 : -d / 0.3)));
    if (!go) { q.tg = 0; q.done = false; } else q.tg += d;
    grp.visible = q.rise > 0.001;
    const time = state.clock.elapsedTime;
    const ez = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    if (!go) {
      const r = ez(q.rise);
      grp.position.set(1.15, 2.57 + 0.12 + r * 0.55 + Math.sin(time * 2) * 0.03 * r, -0.2);
      grp.rotation.set(0, Math.sin(time * 1.1) * 0.5, 0);
    } else {
      const u1 = Math.min(1, q.tg / 1.0), u2 = Math.min(1, Math.max(0, (q.tg - 1.0) / 0.55));
      const e1 = ez(u1), v = 1 - e1;
      const P0 = new THREE.Vector3(1.15, 2.57 + 0.12 + 0.55, -0.2), C1 = new THREE.Vector3(1.2, 3.7, 0.25), C2 = new THREE.Vector3(1.0, 3.3, 0.5);
      const pos = new THREE.Vector3().addScaledVector(P0, v * v * v).addScaledVector(C1, 3 * v * v * e1).addScaledVector(C2, 3 * v * e1 * e1).addScaledVector(DRIVE_START, e1 * e1 * e1);
      pos.lerpVectors(pos, DRIVE_PLUG, ez(u2) * (u1 >= 1 ? 1 : 0));
      grp.position.copy(pos);
      grp.rotation.set(0, (1 - e1) * Math.sin(time * 1.1) * 0.5, e1 * Math.PI / 2);
      if (u2 >= 1 && !q.done && q.tg > 1.55 + 0.45) { q.done = true; onPlugged(); }
    }
    const lit = go && q.tg > 1.55;
    if (led.current) led.current.color.set(lit ? "#5aff9a" : "#ffb347").multiplyScalar(lit ? 1 : 0.6 + 0.4 * Math.sin(time * 5));
    if (glow.current) glow.current.intensity = landed ? (go ? 0.6 : 2.2 + Math.sin(time * 3) * 0.6) : 0;
  });
  const body = hover && landed && !go ? "#e4ff6b" : "#c6f432";
  return (
    <group
      ref={g}
      visible={false}
      onPointerOver={(e) => { e.stopPropagation(); setHover(true); }}
      onPointerOut={() => setHover(false)}
      onClick={(e) => { e.stopPropagation(); if (landed && !go) onClick(); }}
    >
      <RoundedBox args={[0.17, 0.34, 0.065]} radius={0.025} smoothness={3} position={[0, -0.05, 0]} castShadow>
        <meshStandardMaterial color={body} roughness={0.35} emissive={body} emissiveIntensity={hover && landed && !go ? 0.5 : 0.18} />
      </RoundedBox>
      <mesh position={[0, 0.0, 0.0335]}><boxGeometry args={[0.1, 0.2, 0.004]} /><meshStandardMaterial color="#14182b" roughness={0.5} /></mesh>
      <mesh position={[0, 0.215, 0]} castShadow><boxGeometry args={[0.12, 0.17, 0.024]} /><meshStandardMaterial color="#c9ced8" roughness={0.25} metalness={0.85} /></mesh>
      {[-0.03, 0.03].map((x) => <mesh key={x} position={[x, 0.225, 0.0125]}><boxGeometry args={[0.026, 0.05, 0.003]} /><meshStandardMaterial color="#2a2d35" /></mesh>)}
      <mesh position={[0, -0.185, 0.034]}><sphereGeometry args={[0.013, 10, 8]} /><meshBasicMaterial ref={led} color="#ffb347" toneMapped={false} /></mesh>
      <pointLight ref={glow} position={[0, 0.1, 0.2]} intensity={0} distance={2.2} decay={1.8} color="#d6ff5a" />
    </group>
  );
}

export type SkillsIO = { landed: boolean; go: boolean; plugged: boolean; screenView: boolean; onDrive: () => void; onPlugged: () => void; onScreen: () => void };

function Desk({ env, lampOn, onLamp, skills }: { env: EnvRef; lampOn: boolean; onLamp: () => void; skills: SkillsIO }) {
  const x = 9.6;
  const codeTex = useMemo(() => canvasTex(512, 318, paintCode), []);
  const screen = useRef<THREE.MeshBasicMaterial>(null);
  const [lapHover, setLapHover] = useState(false);
  useCursor(lapHover && skills.plugged && !skills.screenView);
  // the skills screen is drawn on its own canvas; it animates for a few seconds once the camera reaches the laptop
  const sk = useMemo(() => {
    const cv = document.createElement("canvas"); cv.width = 1024; cv.height = 634;
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
    return { cv, tex, g: cv.getContext("2d")!, t0: -1, last: -1, tp: -1 };
  }, []);
  useFrame((state) => {
    const k = lampK(env.current);
    if (screen.current) screen.current.color.setScalar(k);
    if (!skills.plugged) { sk.t0 = -1; sk.last = -1; sk.tp = -1; return; }
    const now = state.clock.elapsedTime;
    if (sk.t0 < 0) sk.t0 = now + 1.2;
    const p = Math.min(1, Math.max(0, (now - sk.t0) / 3.6));
    if (p !== sk.last && (p === 0 || p === 1 || now - sk.tp > 0.04)) {
      paintSkillsScreen(sk.g, 1024, 634, p); sk.tex.needsUpdate = true; sk.last = p; sk.tp = now;
    }
  });
  return (
    <group position={[x, 0, 0]}>
      <Box s={[3.6, 0.14, 1.6]} p={[0, 2.5, 0]} c="#e9d3b6" ro={0.55} />
      {([[-1.7, -0.7], [1.7, -0.7], [-1.7, 0.7], [1.7, 0.7]] as [number, number][]).map(([lx, lz], i) => (
        <Box key={i} s={[0.12, 2.5, 0.12]} p={[lx, 1.25, lz]} c="#caa87c" />
      ))}
      <Box s={[3.4, 0.5, 1.4]} p={[0, 2.18, 0]} c="#dcc3a0" ro={0.6} />
      {/* laptop (tap it again, once the drive is in, to look at the screen) */}
      <group
        onPointerOver={(e) => { if (skills.plugged) { e.stopPropagation(); setLapHover(true); } }}
        onPointerOut={() => setLapHover(false)}
        onClick={(e) => { if (skills.plugged && !skills.screenView) { e.stopPropagation(); skills.onScreen(); } }}
      >
      <Box s={[1.1, 0.05, 0.75]} p={[-0.7, 2.6, 0.1]} c="#d5d9e2" ro={0.4} />
      <group position={[-0.7, 2.62, -0.26]} rotation={[-0.2, 0, 0]}>
        <Box s={[1.1, 0.72, 0.04]} p={[0, 0.36, 0]} c="#d5d9e2" ro={0.4} />
        <mesh position={[0, 0.36, 0.025]}><planeGeometry args={[1.0, 0.62]} /><meshBasicMaterial ref={screen} map={skills.plugged ? sk.tex : codeTex} color="#000000" /></mesh>
      </group>
      </group>
      <DeskLamp on={lampOn} onToggle={onLamp} />
      <FlashDrive landed={skills.landed} go={skills.go} onClick={skills.onDrive} onPlugged={skills.onPlugged} />
      {/* mug */}
      <Cyl r={0.12} h={0.22} p={[0.15, 2.68, 0.55]} c="#fbf4e6" />
      {/* chair */}
      <group position={[0.2, 0, 2.3]} rotation={[0, 0.25, 0]}>
        <Soft s={[1.3, 0.2, 1.3]} p={[0, 1.55, 0]} c="#27b5c9" r={0.08} />
        <Soft s={[1.3, 1.2, 0.18]} p={[0, 2.25, 0.62]} c="#27b5c9" r={0.08} />
        <Cyl r={0.06} h={1.4} p={[0, 0.8, 0]} c="#14182b" />
        {[0, 1, 2, 3, 4].map((i) => {
          const a = (i / 5) * Math.PI * 2;
          return <Box key={i} s={[0.7, 0.06, 0.08]} p={[Math.cos(a) * 0.35, 0.08, Math.sin(a) * 0.35]} r={[0, -a, 0]} c="#14182b" />;
        })}
      </group>
    </group>
  );
}

function Window({ env }: { env: EnvRef }) {
  const reg = useWorld(env);
  const glass = useMemo(() => reg(new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide }), "#9fb8ff"), [reg]);
  const glowTex = useMemo(() => canvasTex(256, 256, paintGlow), []);
  const glowMat = useRef<THREE.MeshBasicMaterial>(null);
  const sashL = useRef<THREE.Group>(null);
  const sashR = useRef<THREE.Group>(null);
  const curL = useRef<THREE.Group>(null);
  const curR = useRef<THREE.Group>(null);
  const spill = useRef<THREE.PointLight>(null);
  useFrame(() => {
    const e = env.current;
    if (glowMat.current) glowMat.current.color.setScalar(0.5 * e.flood);
    if (spill.current) spill.current.intensity = 40 * e.flood;
    // casements swing into the room; curtains are pushed aside
    if (sashL.current) sashL.current.rotation.y = -1.75 * e.sash;
    if (sashR.current) sashR.current.rotation.y = 1.75 * e.sash;
    if (curL.current) { curL.current.position.x = -2.0 - 0.4 * e.sash; curL.current.rotation.z = 0.05 * e.sash; }
    if (curR.current) { curR.current.position.x = 2.0 + 0.4 * e.sash; curR.current.rotation.z = -0.05 * e.sash; }
  });
  const Sash = ({ r, hinge, dir }: { r: React.RefObject<THREE.Group | null>; hinge: number; dir: 1 | -1 }) => (
    <group ref={r} position={[hinge, 0, 0.13]}>
      <group position={[dir * 0.725, 0, 0]}>
        <Box s={[1.45, 0.09, 0.07]} p={[0, 1.75, 0]} c="#ffffff" ro={0.5} />
        <Box s={[1.45, 0.09, 0.07]} p={[0, -1.75, 0]} c="#ffffff" ro={0.5} />
        <Box s={[0.09, 3.6, 0.07]} p={[-0.68, 0, 0]} c="#ffffff" ro={0.5} />
        <Box s={[0.09, 3.6, 0.07]} p={[0.68, 0, 0]} c="#ffffff" ro={0.5} />
        <Box s={[1.3, 0.05, 0.05]} p={[0, 0.1, 0]} c="#ffffff" ro={0.5} />
        {/* the glass: a faint cool sheen so it reads as a window from outside */}
        <mesh renderOrder={6}>
          <planeGeometry args={[1.3, 3.4]} />
          <primitive object={glass} attach="material" />
        </mesh>
      </group>
    </group>
  );
  return (
    <group position={[WIN.x, WIN.y, WALL_Z + 0.02]}>
      {/* frame: four bars around the opening, so you can see straight through it */}
      <Box s={[3.3, 0.2, 0.16]} p={[0, 1.9, 0]} c="#ffffff" ro={0.5} />
      <Box s={[3.3, 0.2, 0.16]} p={[0, -1.9, 0]} c="#ffffff" ro={0.5} />
      <Box s={[0.2, 4.0, 0.16]} p={[-1.55, 0, 0]} c="#ffffff" ro={0.5} />
      <Box s={[0.2, 4.0, 0.16]} p={[1.55, 0, 0]} c="#ffffff" ro={0.5} />
      <Sash r={sashL} hinge={-1.45} dir={1} />
      <Sash r={sashR} hinge={1.45} dir={-1} />
      {/* sills, inside and out */}
      <Box s={[3.7, 0.16, 0.5]} p={[0, -2.08, 0.2]} c="#ffffff" ro={0.5} />
      <Box s={[3.7, 0.16, 0.5]} p={[0, -2.08, -0.5]} c="#bdb7ad" ro={0.7} />
      <group ref={curL} position={[-2.0, -0.1, 0.3]}><Soft s={[0.8, 4.4, 0.3]} p={[0, 0, 0]} c="#f6c9d0" r={0.1} /></group>
      <group ref={curR} position={[2.0, -0.1, 0.3]}><Soft s={[0.8, 4.4, 0.3]} p={[0, 0, 0]} c="#f6c9d0" r={0.1} /></group>
      <Box s={[5.2, 0.08, 0.08]} p={[0, 2.25, 0.35]} c="#8a6a48" />
      {/* warm light spilling out of the opened window */}
      <mesh position={[0, -0.3, -1.6]} rotation={[0, Math.PI, 0]} renderOrder={7}>
        <planeGeometry args={[9, 9]} />
        <meshBasicMaterial ref={glowMat} map={glowTex} color="#000000" transparent depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} />
      </mesh>
      <pointLight ref={spill} position={[0, -0.2, 0.9]} intensity={0} distance={14} decay={1.6} color="#ffd9a0" />
    </group>
  );
}

/** The overhead room light that makes the inside glow warmly through the glass. */
function RoomLight({ env }: { env: EnvRef }) {
  const l = useRef<THREE.PointLight>(null);
  const bulb = useRef<THREE.MeshBasicMaterial>(null);
  useFrame(() => {
    const e = env.current, k = e.lit * (1 - 0.95 * e.sun);
    if (l.current) l.current.intensity = 95 * k;
    if (bulb.current) bulb.current.color.set("#ffe7b8").multiplyScalar(k);
  });
  return (
    <group position={[9.6, 0, 4.5]}>
      <Cyl r={0.012} h={2.6} p={[0, 12.7, 0]} c="#2a2a33" />
      <mesh position={[0, 11.2, 0]}><sphereGeometry args={[0.55, 20, 16]} /><meshBasicMaterial ref={bulb} color="#000000" /></mesh>
      <pointLight ref={l} position={[0, 10.6, 0]} intensity={0} distance={34} decay={1.5} color="#ffd9a6" />
    </group>
  );
}

function FloorLamp({ env, onToggle }: { env: EnvRef; onToggle: () => void }) {
  const shade = useRef<THREE.MeshStandardMaterial>(null);
  const light = useRef<THREE.PointLight>(null);
  useFrame(() => {
    const e = env.current, k = e.lf * (1 - 0.95 * e.sun);
    if (shade.current) shade.current.emissiveIntensity = 0.7 * k;
    if (light.current) light.current.intensity = 5.5 * k;
  });
  return (
    <group position={[6.6, 0, -0.1]}>
      <Tap onToggle={onToggle} hit={{ size: [1.3, 5.4, 1.3], pos: [0, 2.7, 0] }}>
        <Cyl r={0.35} h={0.08} p={[0, 0.04, 0]} c="#14182b" />
        <Cyl r={0.03} h={4.6} p={[0, 2.35, 0]} c="#14182b" />
        <mesh position={[0, 4.75, 0]}>
          <cylinderGeometry args={[0.35, 0.55, 0.65, 24, 1, true]} />
          <meshStandardMaterial ref={shade} color="#fff3d6" emissive="#ffe2a8" emissiveIntensity={0} side={THREE.DoubleSide} />
        </mesh>
      </Tap>
      <pointLight ref={light} position={[0, 4.6, 0.4]} intensity={0} distance={8} decay={1.6} color="#ffe2b0" />
    </group>
  );
}

function Plant({ p }: { p: V3 }) {
  const leaves: [V3, V3][] = [[[0, 1.9, 0], [1, 1.3, 1]], [[-0.45, 1.55, 0.1], [0.8, 1.1, 0.8]], [[0.45, 1.6, -0.1], [0.8, 1.1, 0.8]], [[0.1, 1.2, 0.4], [0.7, 0.9, 0.7]], [[-0.15, 1.3, -0.4], [0.7, 0.9, 0.7]]];
  return (
    <group position={p}>
      <Cyl r={0.5} h={0.9} p={[0, 0.45, 0]} c="#e8c4a0" ro={0.7} />
      <Cyl r={0.52} h={0.12} p={[0, 0.92, 0]} c="#c9a07a" ro={0.7} />
      {leaves.map(([lp, sc], i) => <Sphere key={i} r={0.48} p={lp} sc={sc} c={i % 2 ? "#4f9d4a" : "#6dbb5a"} />)}
    </group>
  );
}

export default function Bedroom({ env, lamps, onLamp, skills }: { env: EnvRef; lamps: { n: boolean; f: boolean; d: boolean }; onLamp: (k: "n" | "f" | "d") => void; skills: SkillsIO }) {
  const reg = useWorld(env);
  const wood = useMemo(() => tile(canvasTex(512, 512, paintWood), ROOM_W / 4, DEPTH / 4), []);
  const paper = useMemo(() => tile(canvasTex(512, 512, paintWallpaper), ROOM_W / 4, WALL_H / 4), []);
  const paperWorld = useMemo(() => tile(canvasTex(512, 512, paintWallpaper), 0.25, 0.25), []); // uv = world units
  const rug = useMemo(() => canvasTex(512, 512, paintRug), []);
  const posters = useMemo(() => [0, 1, 2].map((v) => canvasTex(256, 340, (g, w, h) => paintPoster(g, w, h, v))), []);

  // the back wall with a real opening for the window, plus the brick face seen from the street
  const { wallGeo, facadeGeo } = useMemo(() => {
    const outline = () => {
      const sh = new THREE.Shape();
      sh.moveTo(ROOM_X0, 0); sh.lineTo(ROOM_X1, 0); sh.lineTo(ROOM_X1, WALL_H); sh.lineTo(ROOM_X0, WALL_H);
      const hole = new THREE.Path();
      const x0 = WIN.x - WIN.w / 2, x1 = WIN.x + WIN.w / 2, y0 = WIN.y - WIN.h / 2, y1 = WIN.y + WIN.h / 2;
      hole.moveTo(x0, y0); hole.lineTo(x0, y1); hole.lineTo(x1, y1); hole.lineTo(x1, y0);
      sh.holes.push(hole);
      return sh;
    };
    return {
      wallGeo: new THREE.ExtrudeGeometry(outline(), { depth: 0.2, bevelEnabled: false }),
      facadeGeo: new THREE.ShapeGeometry(outline()),
    };
  }, []);
  const facadeMat = useMemo(() => {
    const t = canvasTex(1024, 512, paintBrickNight);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(1 / 16, 1 / 8);
    // line the painted windows up with the real one
    t.offset.set(((4 - WIN.x) / 16 + 1) % 1, ((4 - WIN.y) / 8 + 1) % 1);
    return reg(new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide, toneMapped: false }), "#ffffff", (e) => 1 + 0.9 * e.sun);
  }, [reg]);
  const roofMat = useMemo(() => reg(new THREE.MeshBasicMaterial({ toneMapped: false }), "#1b1c25", (e) => 1 + 1.5 * e.sun), [reg]);

  return (
    <group>
      {/* floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[ROOM_CX, 0, -1 + DEPTH / 2]} receiveShadow>
        <planeGeometry args={[ROOM_W, DEPTH]} />
        <meshStandardMaterial map={wood} roughness={0.6} />
      </mesh>
      {/* ceiling, and the roof seen from outside */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[ROOM_CX, WALL_H, -1 + DEPTH / 2]}>
        <planeGeometry args={[ROOM_W, DEPTH]} />
        <meshStandardMaterial color="#d9ccd6" roughness={0.95} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[ROOM_CX, WALL_H + 0.05, -1 + DEPTH / 2]} material={roofMat}>
        <planeGeometry args={[ROOM_W, DEPTH]} />
      </mesh>

      {/* back wall: wallpaper inside, brick outside, a window-shaped hole through both */}
      <mesh geometry={wallGeo} position={[0, 0, WALL_Z - 0.2]} receiveShadow>
        <meshStandardMaterial attach="material-0" map={paperWorld} roughness={0.95} />
        <meshStandardMaterial attach="material-1" color="#e9d9de" roughness={0.95} />
      </mesh>
      <mesh geometry={facadeGeo} position={[0, 0, WALL_Z - 0.215]} material={facadeMat} />
      <Box s={[ROOM_W, 1.9, 0.06]} p={[ROOM_CX, 0.95, WALL_Z + 0.03]} c="#cfe0ee" ro={0.8} />
      <Box s={[ROOM_W, 0.12, 0.12]} p={[ROOM_CX, 1.92, WALL_Z + 0.05]} c="#ffffff" ro={0.6} />
      <Box s={[ROOM_W, 0.34, 0.1]} p={[ROOM_CX, 0.17, WALL_Z + 0.06]} c="#ffffff" ro={0.6} />
      {/* side walls and the front wall, which closes the room (the camera ends up inside) */}
      <mesh position={[ROOM_X0 - 0.1, WALL_H / 2, -1 + DEPTH / 2]} receiveShadow><boxGeometry args={[0.2, WALL_H, DEPTH]} /><meshStandardMaterial color="#f3e2e7" roughness={0.95} /></mesh>
      <mesh position={[ROOM_X1 + 0.1, WALL_H / 2, -1 + DEPTH / 2]} receiveShadow><boxGeometry args={[0.2, WALL_H, DEPTH]} /><meshStandardMaterial color="#f3e2e7" roughness={0.95} /></mesh>
      <mesh position={[ROOM_CX, WALL_H / 2, -1 + DEPTH + 0.1]} receiveShadow><boxGeometry args={[ROOM_W, WALL_H, 0.2]} /><meshStandardMaterial map={paper} roughness={0.95} /></mesh>
      <RoomLight env={env} />

      {/* rug in front of the wardrobe (the open door swings over it) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[1.0, 0.025, 5.6]} scale={[1, 0.74, 1]} receiveShadow>
        <circleGeometry args={[4.6, 64]} />
        <meshStandardMaterial map={rug} roughness={0.95} />
      </mesh>

      <Bed />
      <Nightstand env={env} onToggle={() => onLamp("n")} />
      <Desk env={env} lampOn={lamps.d} onLamp={() => onLamp("d")} skills={skills} />
      <Window env={env} />
      <FairyLights env={env} />

      {/* posters above the bed */}
      {([[-9.7, 5.4], [-8.1, 5.9], [-6.5, 5.4]] as [number, number][]).map(([px, py], i) => (
        <group key={i} position={[px, py, WALL_Z + 0.06]}>
          <Box s={[1.2, 1.55, 0.06]} c="#ffffff" ro={0.5} />
          <mesh position={[0, 0, 0.04]}><planeGeometry args={[1.05, 1.4]} /><meshStandardMaterial map={posters[i]} roughness={0.7} /></mesh>
        </group>
      ))}

      {/* beanbag, plants, floor lamp */}
      <Soft s={[2.0, 1.3, 2.0]} p={[7.2, 0.68, 3.4]} c="#27b5c9" r={0.55} rot={[0, 0.5, 0]} />
      <Soft s={[1.3, 0.7, 1.3]} p={[7.2, 1.25, 3.2]} c="#2fc3d8" r={0.35} rot={[0.1, 0.5, 0]} />
      <Plant p={[13.6, 0, 0.1]} />
      <Plant p={[-12.4, 0, 0.0]} />
      <FloorLamp env={env} onToggle={() => onLamp("f")} />
    </group>
  );
}
