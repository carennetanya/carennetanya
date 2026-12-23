"use client";

import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import type { EnvRef } from "@/lib/types";

/*
 * Christmas mode decorations: a tree and presents beside the wardrobe, a garland along its top,
 * and a wreath on the left door. Everything pops in with a little overshoot when the mode is switched on.
 */

type V3 = [number, number, number];
const easeOutBack = (t: number) => { const c1 = 1.5, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };

function Pop({ env, at, children }: { env: EnvRef; at: V3; children: React.ReactNode }) {
  const g = useRef<THREE.Group>(null);
  useFrame(() => {
    const x = env.current.xmas;
    if (!g.current) return;
    g.current.visible = x > 0.01;
    g.current.scale.setScalar(Math.max(0.001, easeOutBack(Math.min(1, x))));
  });
  return <group ref={g} position={at} visible={false}>{children}</group>;
}

const Ball = ({ p, r = 0.09, c }: { p: V3; r?: number; c: string }) => (
  <mesh position={p} castShadow><sphereGeometry args={[r, 14, 12]} /><meshStandardMaterial color={c} roughness={0.25} metalness={0.5} /></mesh>
);
const Glow = ({ p, r = 0.05, c }: { p: V3; r?: number; c: string }) => (
  <mesh position={p}><sphereGeometry args={[r, 8, 8]} /><meshBasicMaterial color={c} toneMapped={false} /></mesh>
);

function Tree({ env }: { env: EnvRef }) {
  const light = useRef<THREE.PointLight>(null);
  useFrame(() => { if (light.current) light.current.intensity = 5 * env.current.xmas; });
  const tiers: [number, number, number][] = [[1.45, 1.2, 1.7], [2.25, 0.98, 1.5], [2.95, 0.76, 1.3], [3.55, 0.54, 1.1]];
  const items = useMemo(() => {
    const balls: { p: V3; c: string }[] = [], lights: { p: V3; c: string }[] = [];
    const cols = ["#d62f3a", "#f2c14e", "#2f6fe0", "#e8e8f0"];
    const lcols = ["#ff5a5a", "#ffd24a", "#5affa0", "#7ab8ff"];
    tiers.forEach(([cy, r, h], i) => {
      for (let j = 0; j < 5; j++) {
        const a = (j / 5) * Math.PI * 2 + i * 0.7;
        const f = 0.18 + ((j * 37 + i * 11) % 20) / 100;
        const rr = r * (1 - f) * 0.92;
        balls.push({ p: [Math.cos(a) * rr, cy - h / 2 + f * h, Math.sin(a) * rr], c: cols[(i + j) % 4] });
      }
      for (let j = 0; j < 7; j++) {
        const a = (j / 7) * Math.PI * 2 + i * 1.3 + 0.4;
        const f = 0.45 + ((j * 23 + i * 7) % 25) / 100;
        const rr = r * (1 - f) * 0.97;
        lights.push({ p: [Math.cos(a) * rr, cy - h / 2 + f * h, Math.sin(a) * rr], c: lcols[(i * 3 + j) % 4] });
      }
    });
    return { balls, lights };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <>
      <mesh position={[0, 0.3, 0]} castShadow><cylinderGeometry args={[0.38, 0.3, 0.6, 20]} /><meshStandardMaterial color="#b5472f" roughness={0.7} /></mesh>
      <mesh position={[0, 0.8, 0]} castShadow><cylinderGeometry args={[0.12, 0.14, 0.5, 10]} /><meshStandardMaterial color="#4a2f1c" roughness={0.9} /></mesh>
      {tiers.map(([cy, r, h], i) => (
        <mesh key={i} position={[0, cy, 0]} castShadow receiveShadow>
          <coneGeometry args={[r, h, 28]} />
          <meshStandardMaterial color={i % 2 ? "#1f6b3b" : "#25794a"} roughness={0.85} />
        </mesh>
      ))}
      {items.balls.map((b, i) => <Ball key={i} p={b.p} c={b.c} />)}
      {items.lights.map((b, i) => <Glow key={i} p={b.p} c={b.c} />)}
      <mesh position={[0, 4.3, 0]}><octahedronGeometry args={[0.22, 0]} /><meshBasicMaterial color="#ffd24a" toneMapped={false} /></mesh>
      <pointLight ref={light} position={[0, 2.6, 0.8]} intensity={0} distance={8} decay={1.5} color="#ffcf8a" />
    </>
  );
}

function Present({ at, s, c, ribbon }: { at: V3; s: V3; c: string; ribbon: string }) {
  return (
    <group position={[at[0], s[1] / 2, at[2]]} rotation={[0, at[0] * 0.3, 0]}>
      <mesh castShadow receiveShadow><boxGeometry args={s} /><meshStandardMaterial color={c} roughness={0.5} /></mesh>
      <mesh><boxGeometry args={[s[0] + 0.02, s[1] + 0.02, 0.1]} /><meshStandardMaterial color={ribbon} roughness={0.4} /></mesh>
      <mesh><boxGeometry args={[0.1, s[1] + 0.02, s[2] + 0.02]} /><meshStandardMaterial color={ribbon} roughness={0.4} /></mesh>
      <mesh position={[0, s[1] / 2 + 0.07, 0]} rotation={[0, 0, 0.5]}><boxGeometry args={[0.28, 0.1, 0.1]} /><meshStandardMaterial color={ribbon} /></mesh>
      <mesh position={[0, s[1] / 2 + 0.07, 0]} rotation={[0, 0, -0.5]}><boxGeometry args={[0.28, 0.1, 0.1]} /><meshStandardMaterial color={ribbon} /></mesh>
    </group>
  );
}

function Garland() {
  const { curve, deco } = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    const deco: { p: V3; kind: "ball" | "light"; c: string }[] = [];
    const x0 = -3.3, x1 = 5.5, N = 120, swags = 4, cx = (x0 + x1) / 2;
    const cols = ["#d62f3a", "#f2c14e", "#d62f3a"];
    const lc = ["#ff5a5a", "#ffd24a", "#5affa0", "#fff0b8"];
    for (let i = 0; i <= N; i++) {
      const x = x0 + ((x1 - x0) * i) / N;
      const u = (i / N) * swags;
      const y = -0.34 * Math.sin(Math.PI * (u % 1));
      pts.push(new THREE.Vector3(x - cx, y, 0));
      if (i % 6 === 3) deco.push({ p: [x - cx, y - 0.06, 0.05], kind: "light", c: lc[(i / 6 | 0) % 4] });
      if (i % 30 === 15) deco.push({ p: [x - cx, y - 0.12, 0.06], kind: "ball", c: cols[(i / 30 | 0) % 3] });
    }
    return { curve: new THREE.CatmullRomCurve3(pts), deco };
  }, []);
  return (
    <>
      <mesh castShadow><tubeGeometry args={[curve, 300, 0.085, 7, false]} /><meshStandardMaterial color="#1f6b3b" roughness={0.9} /></mesh>
      {deco.map((d, i) => d.kind === "light" ? <Glow key={i} p={d.p} c={d.c} r={0.06} /> : <Ball key={i} p={d.p} c={d.c} r={0.13} />)}
    </>
  );
}

function Wreath() {
  const berries = useMemo(() => Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * Math.PI * 2 + 0.3; return [Math.cos(a) * 0.55, Math.sin(a) * 0.55, 0.08] as V3; }), []);
  return (
    <>
      <mesh castShadow><torusGeometry args={[0.55, 0.14, 12, 36]} /><meshStandardMaterial color="#1f6b3b" roughness={0.9} /></mesh>
      <mesh rotation={[0, 0, 0.5]}><torusGeometry args={[0.55, 0.1, 10, 36]} /><meshStandardMaterial color="#2c8650" roughness={0.9} /></mesh>
      {berries.map((p, i) => <Ball key={i} p={p} r={0.055} c="#d62f3a" />)}
      <group position={[0, -0.55, 0.12]}>
        <mesh position={[-0.17, 0, 0]} rotation={[0, 0, 0.5]}><boxGeometry args={[0.32, 0.14, 0.07]} /><meshStandardMaterial color="#c4262e" roughness={0.5} /></mesh>
        <mesh position={[0.17, 0, 0]} rotation={[0, 0, -0.5]}><boxGeometry args={[0.32, 0.14, 0.07]} /><meshStandardMaterial color="#c4262e" roughness={0.5} /></mesh>
        <mesh><sphereGeometry args={[0.08, 12, 10]} /><meshStandardMaterial color="#a31d25" roughness={0.5} /></mesh>
        <mesh position={[-0.07, -0.2, -0.01]} rotation={[0, 0, 0.18]}><boxGeometry args={[0.1, 0.34, 0.04]} /><meshStandardMaterial color="#c4262e" /></mesh>
        <mesh position={[0.07, -0.2, -0.01]} rotation={[0, 0, -0.18]}><boxGeometry args={[0.1, 0.34, 0.04]} /><meshStandardMaterial color="#c4262e" /></mesh>
      </group>
    </>
  );
}


function Snowman() {
  return (
    <group>
      <mesh position={[0, 0.5, 0]} castShadow><sphereGeometry args={[0.52, 24, 18]} /><meshStandardMaterial color="#f4f7ff" roughness={0.9} /></mesh>
      <mesh position={[0, 1.2, 0]} castShadow><sphereGeometry args={[0.38, 24, 18]} /><meshStandardMaterial color="#f4f7ff" roughness={0.9} /></mesh>
      <mesh position={[0, 1.76, 0]} castShadow><sphereGeometry args={[0.28, 22, 16]} /><meshStandardMaterial color="#f4f7ff" roughness={0.9} /></mesh>
      {[[-0.09, 1.82], [0.09, 1.82]].map(([x, y], i) => <mesh key={i} position={[x, y, 0.25]}><sphereGeometry args={[0.03, 8, 8]} /><meshBasicMaterial color="#15151c" /></mesh>)}
      <mesh position={[0, 1.74, 0.34]} rotation={[Math.PI / 2, 0, 0]}><coneGeometry args={[0.045, 0.28, 10]} /><meshStandardMaterial color="#f08a24" roughness={0.6} /></mesh>
      {[0.95, 1.2, 0.5].map((y, i) => <mesh key={i} position={[0, y, i === 2 ? 0.5 : 0.36]}><sphereGeometry args={[0.04, 8, 8]} /><meshBasicMaterial color="#15151c" /></mesh>)}
      {/* scarf and hat */}
      <mesh position={[0, 1.5, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.27, 0.07, 10, 28]} /><meshStandardMaterial color="#c4262e" roughness={0.7} /></mesh>
      <mesh position={[0.2, 1.3, 0.2]} rotation={[0.2, 0, -0.15]}><boxGeometry args={[0.1, 0.34, 0.06]} /><meshStandardMaterial color="#c4262e" roughness={0.7} /></mesh>
      <mesh position={[0, 2.0, 0]}><cylinderGeometry args={[0.3, 0.3, 0.03, 20]} /><meshStandardMaterial color="#1b1b24" roughness={0.6} /></mesh>
      <mesh position={[0, 2.18, 0]}><cylinderGeometry args={[0.2, 0.22, 0.34, 20]} /><meshStandardMaterial color="#1b1b24" roughness={0.6} /></mesh>
      <mesh position={[0, 2.08, 0]}><cylinderGeometry args={[0.225, 0.225, 0.06, 20]} /><meshStandardMaterial color="#c4262e" roughness={0.6} /></mesh>
      {/* arms */}
      {[-1, 1].map((sg) => <mesh key={sg} position={[sg * 0.5, 1.3, 0]} rotation={[0, 0, sg * -0.9]}><cylinderGeometry args={[0.018, 0.024, 0.55, 6]} /><meshStandardMaterial color="#5a3a22" roughness={0.9} /></mesh>)}
    </group>
  );
}

function CandyCane({ at, rot = 0 }: { at: V3; rot?: number }) {
  const curve = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 8; i++) pts.push(new THREE.Vector3(0, (i / 8) * 1.1, 0));
    for (let i = 1; i <= 10; i++) { const a = (i / 10) * Math.PI; pts.push(new THREE.Vector3(0.16 - Math.cos(a) * 0.16, 1.1 + Math.sin(a) * 0.16, 0)); }
    return new THREE.CatmullRomCurve3(pts);
  }, []);
  const stripes = useMemo(() => Array.from({ length: 10 }, (_, i) => curve.getPoint((i + 0.5) / 10)), [curve]);
  return (
    <group position={at} rotation={[0.12, rot, 0.1]}>
      <mesh castShadow><tubeGeometry args={[curve, 40, 0.045, 8, false]} /><meshStandardMaterial color="#f6f1ee" roughness={0.4} /></mesh>
      {stripes.map((p, i) => <mesh key={i} position={p}><sphereGeometry args={[0.052, 8, 8]} /><meshStandardMaterial color="#d9262f" roughness={0.4} /></mesh>)}
    </group>
  );
}

/** A glowing bauble or star on a string, hanging from the ceiling. */
function Hanging({ at, drop, c, star }: { at: V3; drop: number; c: string; star?: boolean }) {
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => { if (g.current) g.current.rotation.z = Math.sin(clock.elapsedTime * 0.8 + at[0]) * 0.04; });
  return (
    <group ref={g} position={at}>
      <mesh position={[0, -drop / 2, 0]}><cylinderGeometry args={[0.008, 0.008, drop, 4]} /><meshBasicMaterial color="#d8c9a8" /></mesh>
      <group position={[0, -drop, 0]}>
        {star
          ? <mesh><octahedronGeometry args={[0.3, 0]} /><meshBasicMaterial color={c} toneMapped={false} /></mesh>
          : <mesh><sphereGeometry args={[0.2, 16, 12]} /><meshStandardMaterial color={c} emissive={c} emissiveIntensity={0.55} roughness={0.2} metalness={0.5} /></mesh>}
        <pointLight intensity={star ? 2.5 : 1.4} distance={5} decay={1.6} color={c} />
      </group>
    </group>
  );
}

/** Stockings hung along a ribbon. */
function Stockings() {
  const cols = ["#c4262e", "#2f7d4f", "#c4262e"];
  return (
    <group>
      <mesh rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.025, 0.025, 2.6, 6]} /><meshStandardMaterial color="#b8923a" roughness={0.5} metalness={0.6} /></mesh>
      {cols.map((c, i) => (
        <group key={i} position={[-0.9 + i * 0.9, 0, 0.02]}>
          <mesh position={[0, -0.34, 0]}><boxGeometry args={[0.3, 0.6, 0.1]} /><meshStandardMaterial color={c} roughness={0.8} /></mesh>
          <mesh position={[0.1, -0.68, 0]}><boxGeometry args={[0.42, 0.22, 0.1]} /><meshStandardMaterial color={c} roughness={0.8} /></mesh>
          <mesh position={[0, -0.04, 0.01]}><boxGeometry args={[0.36, 0.14, 0.13]} /><meshStandardMaterial color="#f6f4ee" roughness={0.9} /></mesh>
        </group>
      ))}
    </group>
  );
}

function Glowlight({ env }: { env: EnvRef }) {
  const l = useRef<THREE.PointLight>(null);
  useFrame(() => { if (l.current) l.current.intensity = 16 * env.current.xmas; });
  return <pointLight ref={l} position={[1.1, 6.6, 3.6]} intensity={0} distance={16} decay={1.5} color="#ffd9a6" />;
}

export default function Christmas({ env }: { env: EnvRef }) {
  return (
    <group>
      <Pop env={env} at={[6.1, 0, 1.5]}><Tree env={env} /></Pop>
      <Pop env={env} at={[1.1, 5.55, 0.98]}><Garland /></Pop>
      <Pop env={env} at={[-2.2, 3.4, 0.92]}><Wreath /></Pop>
      <Pop env={env} at={[-1.0, 0, 3.7]}><group rotation={[0, 0.35, 0]} scale={0.95}><Snowman /></group></Pop>
      <Pop env={env} at={[0, 0, 0]}>
        <CandyCane at={[-3.5, 0, 3.0]} rot={0.4} />
        <CandyCane at={[-3.25, 0, 3.15]} rot={-0.3} />
        <CandyCane at={[5.6, 0, 2.2]} rot={0.2} />
        <Hanging at={[-1.5, 9.8, 2.6]} drop={3.4} c="#e63946" />
        <Hanging at={[1.6, 9.8, 3.4]} drop={3.7} c="#f6c445" star />
        <Hanging at={[4.2, 9.8, 2.4]} drop={3.2} c="#4da3ff" />
        <Hanging at={[7.0, 9.8, 3.2]} drop={3.5} c="#2ec27e" />
        <Hanging at={[-3.6, 9.8, 3.4]} drop={3.8} c="#c23fd1" star />
      </Pop>
      <Pop env={env} at={[-4.3, 3.9, 0.9]}><group scale={0.85}><Stockings /></group></Pop>
      <Glowlight env={env} />
      <Pop env={env} at={[0, 0, 0]}>
        <Present at={[-3.0, 0, 2.0]} s={[0.75, 0.55, 0.7]} c="#c9302c" ribbon="#f4d35e" />
        <Present at={[-2.2, 0, 2.6]} s={[0.5, 0.4, 0.5]} c="#2f7d4f" ribbon="#f6f6f6" />
        <Present at={[3.7, 0, 2.1]} s={[0.8, 0.6, 0.6]} c="#2a63c4" ribbon="#f4d35e" />
        <Present at={[4.7, 0, 2.7]} s={[0.5, 0.5, 0.5]} c="#b5379a" ribbon="#f6f6f6" />
        <Present at={[5.2, 0, 3.5]} s={[0.4, 0.3, 0.4]} c="#e0902d" ribbon="#2f7d4f" />
      </Pop>
    </group>
  );
}
