"use client";

import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { canvasTex, paintCityWindows, paintDaySky, paintGlow, paintNightSky, tile } from "@/lib/draw";
import type { Env, EnvRef } from "@/lib/types";
import { useWorld } from "./world";

/*
 * Everything outside the bedroom, at night: a star-filled sky with a moon, a street with lamps in
 * front of the building, the buildings on either side of it and a skyline rising behind it.
 * All of it is unlit (MeshBasic) so it costs nothing, and it fades up from pitch black with env.world.
 */

const FRONT_Z = -1.1;               // the street face of the bedroom building
const ROOM_X0 = -24, ROOM_X1 = 26;  // the bedroom's span along the street

const seeded = (seed: number) => () => (seed = (seed * 9301 + 49297) % 233280) / 233280;

const lift = (k: number) => (e: Env) => 1 + k * e.sun;   // brighter by day
const night = (k: number) => (e: Env) => 1 - k * e.sun;  // dimmer by day

/** Night sky underneath, daytime sky fading in on top of it as the sun comes up (Real time mode). */
function SkyDome({ env, reg }: { env: EnvRef; reg: ReturnType<typeof useWorld> }) {
  const ref = useRef<THREE.Group>(null);
  const nightMat = useMemo(() => reg(new THREE.MeshBasicMaterial({ map: canvasTex(2048, 1024, paintNightSky), side: THREE.BackSide, depthWrite: false, toneMapped: false })), [reg]);
  const dayMat = useMemo(() => new THREE.MeshBasicMaterial({ map: canvasTex(2048, 1024, paintDaySky), side: THREE.BackSide, depthWrite: false, transparent: true, opacity: 0, toneMapped: false }), []);
  const dusk = useMemo(() => ({ warm: new THREE.Color("#ff9a6b"), white: new THREE.Color("#ffffff"), c: new THREE.Color() }), []);
  useFrame(({ camera }) => {
    ref.current?.position.copy(camera.position);
    const e = env.current;
    dayMat.opacity = Math.min(1, e.sun * 1.6);
    // warm tint while the sun is low (dawn and dusk), neutral at midday
    const t = Math.min(1, Math.max(0, (e.sun - 0.35) / 0.55));
    dusk.c.copy(dusk.warm).lerp(dusk.white, t * t * (3 - 2 * t)).multiplyScalar(e.world);
    dayMat.color.copy(dusk.c);
  });
  return (
    <group ref={ref}>
      <mesh material={nightMat} renderOrder={-100} frustumCulled={false}><sphereGeometry args={[300, 48, 32]} /></mesh>
      <mesh material={dayMat} renderOrder={-99} frustumCulled={false}><sphereGeometry args={[299, 48, 32]} /></mesh>
    </group>
  );
}

function Buildings({ reg }: { reg: ReturnType<typeof useWorld> }) {
  const { items } = useMemo(() => {
    const base = [0, 1, 2, 3].map((v) => canvasTex(256, 256, (g, w, h) => paintCityWindows(g, w, h, v)));
    const rnd = seeded(99);
    const items: { p: [number, number, number]; s: [number, number, number]; m: THREE.MeshBasicMaterial }[] = [];
    const add = (x: number, z: number, w: number, d: number, h: number) => {
      const t = base[Math.floor(rnd() * 4)].clone();
      t.needsUpdate = true;
      tile(t, Math.max(1, Math.round(w / 12.8)), Math.max(1, Math.round(h / 14.4)));
      const m = reg(new THREE.MeshBasicMaterial({ map: t, toneMapped: false }), "#ffffff", lift(1.4));
      items.push({ p: [x, h / 2 - 0.05, z], s: [w, h, d], m });
    };
    // the street wall: buildings on either side of the bedroom, flush with its facade
    for (let x = ROOM_X1 + 0.4, i = 0; x < 170; i++) { const w = 12 + rnd() * 14; add(x + w / 2, FRONT_Z + 11, w, 22, 17 + rnd() * 22); x += w; }
    for (let x = ROOM_X0 - 0.4, i = 0; x > -170; i++) { const w = 12 + rnd() * 14; add(x - w / 2, FRONT_Z + 11, w, 22, 17 + rnd() * 22); x -= w; }
    // the skyline behind the building
    for (let i = 0; i < 46; i++) {
      const w = 10 + rnd() * 18, d = 10 + rnd() * 16;
      add(-190 + rnd() * 400, 34 + rnd() * 120, w, d, 30 + rnd() * 90);
    }
    // a few towers across the street, far off to the sides
    for (let i = 0; i < 10; i++) add((rnd() < 0.5 ? -1 : 1) * (70 + rnd() * 120), -90 - rnd() * 90, 16 + rnd() * 14, 16, 40 + rnd() * 80);
    return { items };
  }, [reg]);
  return (
    <>
      {items.map((b, i) => (
        <mesh key={i} position={b.p} material={b.m}>
          <boxGeometry args={b.s} />
        </mesh>
      ))}
    </>
  );
}

function Street({ reg }: { reg: ReturnType<typeof useWorld> }) {
  const m = useMemo(() => ({
    ground: reg(new THREE.MeshBasicMaterial({ toneMapped: false }), "#14151d", lift(1.3)),
    road: reg(new THREE.MeshBasicMaterial({ toneMapped: false }), "#262a35", lift(1.2)),
    walk: reg(new THREE.MeshBasicMaterial({ toneMapped: false }), "#3d4054", lift(1.0)),
    curb: reg(new THREE.MeshBasicMaterial({ toneMapped: false }), "#4a4c5c", lift(1.0)),
    dash: reg(new THREE.MeshBasicMaterial({ toneMapped: false }), "#a9a58a", lift(0.4)),
    pole: reg(new THREE.MeshBasicMaterial({ toneMapped: false }), "#262733", lift(0.6)),
    bulb: reg(new THREE.MeshBasicMaterial({ toneMapped: false }), "#ffe4ad", night(0.85)),
    glow: reg(new THREE.MeshBasicMaterial({ map: canvasTex(128, 128, paintGlow), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }), "#ffffff", night(1)),
    pool: reg(new THREE.MeshBasicMaterial({ map: canvasTex(128, 128, paintGlow), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }), "#a07840", night(1)),
  }), [reg]);
  const lamps = [-16, -2, 12, 26, 40];
  const dashes = Array.from({ length: 70 }, (_, i) => -140 + i * 6);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.06, 0]} material={m.ground}><planeGeometry args={[1400, 1400]} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.03, -26]} material={m.road}><planeGeometry args={[1000, 40]} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, -3.2]} material={m.walk}><planeGeometry args={[1000, 4.2]} /></mesh>
      <mesh position={[0, 0.07, -5.4]} material={m.curb}><boxGeometry args={[1000, 0.14, 0.3]} /></mesh>
      {dashes.map((x) => (
        <mesh key={x} rotation={[-Math.PI / 2, 0, 0]} position={[x, -0.01, -26]} material={m.dash}><planeGeometry args={[3, 0.25]} /></mesh>
      ))}
      {lamps.map((x) => (
        <group key={x} position={[x, 0, -5.0]}>
          <mesh position={[0, 3.2, 0]} material={m.pole}><cylinderGeometry args={[0.07, 0.1, 6.4, 8]} /></mesh>
          <mesh position={[0, 6.55, -0.1]} material={m.bulb}><sphereGeometry args={[0.28, 12, 10]} /></mesh>
          <mesh position={[0, 6.55, -0.5]} material={m.glow} renderOrder={4}><planeGeometry args={[5.5, 5.5]} /></mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0.4]} material={m.pool} renderOrder={3}><planeGeometry args={[11, 8]} /></mesh>
        </group>
      ))}
    </group>
  );
}

export default function City({ env }: { env: EnvRef }) {
  const reg = useWorld(env);
  return (
    <group>
      <SkyDome env={env} reg={reg} />
      <Street reg={reg} />
      <Buildings reg={reg} />
    </group>
  );
}
