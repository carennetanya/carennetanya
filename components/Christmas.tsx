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

export default function Christmas({ env }: { env: EnvRef }) {
  return (
    <group>
      <Pop env={env} at={[6.1, 0, 1.5]}><Tree env={env} /></Pop>
      <Pop env={env} at={[1.1, 5.55, 0.98]}><Garland /></Pop>
      <Pop env={env} at={[-2.2, 3.4, 0.92]}><Wreath /></Pop>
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
