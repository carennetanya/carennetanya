"use client";

import { useMemo, useRef } from "react";
import * as THREE from "three";
import { RoundedBox } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { Box, Cyl } from "./Wardrobe";
import type { EnvRef } from "@/lib/types";
import { canvasTex, paintPoster, paintQuilt, paintRug, paintSky, paintWallpaper, paintWood, tile } from "@/lib/draw";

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
  // two shared materials, dimmed together by the lighting state
  const mats = useMemo(() => ({
    wire: new THREE.MeshBasicMaterial({ color: "#000000" }),
    warm: new THREE.MeshBasicMaterial({ color: "#000000" }),
    peach: new THREE.MeshBasicMaterial({ color: "#000000" }),
  }), []);
  useFrame(() => {
    const k = env.current.bulbs;
    mats.wire.color.set("#5a4f66").multiplyScalar(Math.max(k, env.current.day));
    mats.warm.color.set("#fff0b8").multiplyScalar(k);
    mats.peach.color.set("#ffd2a1").multiplyScalar(k);
  });
  return (
    <group>
      <mesh material={mats.wire}>
        <tubeGeometry args={[curve, 400, 0.012, 5, false]} />
      </mesh>
      {bulbs.map((b, i) => (
        <mesh key={i} position={b} material={i % 4 === 0 ? mats.peach : mats.warm}>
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

function Nightstand({ env }: { env: EnvRef }) {
  const shade = useRef<THREE.MeshStandardMaterial>(null);
  const light = useRef<THREE.PointLight>(null);
  useFrame(() => {
    const k = env.current.lamps;
    if (shade.current) shade.current.emissiveIntensity = 0.9 * k;
    if (light.current) light.current.intensity = 2.6 * k;
  });
  return (
    <group position={[-4.75, 0, -0.35]}>
      <Box s={[1.15, 1.5, 1.0]} p={[0, 0.75, 0]} c="#ebd5b8" ro={0.6} />
      <Box s={[1.05, 0.5, 0.04]} p={[0, 1.15, 0.51]} c="#d9bd9a" ro={0.6} />
      <Box s={[1.05, 0.5, 0.04]} p={[0, 0.5, 0.51]} c="#d9bd9a" ro={0.6} />
      <Sphere r={0.05} p={[0, 1.15, 0.56]} c="#8a6a48" />
      <Sphere r={0.05} p={[0, 0.5, 0.56]} c="#8a6a48" />
      {/* lamp */}
      <Cyl r={0.18} h={0.08} p={[0, 1.54, 0.05]} c="#f2c14e" />
      <Cyl r={0.035} h={0.55} p={[0, 1.85, 0.05]} c="#f2c14e" />
      <mesh position={[0, 2.35, 0.05]}>
        <cylinderGeometry args={[0.24, 0.4, 0.5, 24, 1, true]} />
        <meshStandardMaterial ref={shade} color="#ffe7bd" emissive="#ffd08a" emissiveIntensity={0} side={THREE.DoubleSide} />
      </mesh>
      <pointLight ref={light} position={[0, 2.3, 0.2]} intensity={0} distance={7} decay={1.6} color="#ffd9a0" />
      {/* alarm clock + book */}
      <Box s={[0.4, 0.26, 0.18]} p={[0.35, 1.66, 0.2]} c="#e8504a" />
      <Box s={[0.5, 0.1, 0.36]} p={[-0.3, 1.59, 0.25]} c="#27b5c9" />
    </group>
  );
}

function Desk({ env }: { env: EnvRef }) {
  const x = 9.6;
  const screen = useRef<THREE.MeshBasicMaterial>(null);
  const cone = useRef<THREE.MeshStandardMaterial>(null);
  useFrame(() => {
    const k = env.current.lamps;
    if (screen.current) screen.current.color.set("#bfe9f5").multiplyScalar(k);
    if (cone.current) cone.current.emissiveIntensity = 0.25 * k;
  });
  return (
    <group position={[x, 0, 0]}>
      <Box s={[3.6, 0.14, 1.6]} p={[0, 2.5, 0]} c="#e9d3b6" ro={0.55} />
      {([[-1.7, -0.7], [1.7, -0.7], [-1.7, 0.7], [1.7, 0.7]] as [number, number][]).map(([lx, lz], i) => (
        <Box key={i} s={[0.12, 2.5, 0.12]} p={[lx, 1.25, lz]} c="#caa87c" />
      ))}
      <Box s={[3.4, 0.5, 1.4]} p={[0, 2.18, 0]} c="#dcc3a0" ro={0.6} />
      {/* laptop */}
      <Box s={[1.1, 0.05, 0.75]} p={[-0.7, 2.6, 0.1]} c="#d5d9e2" ro={0.4} />
      <group position={[-0.7, 2.62, -0.26]} rotation={[-0.2, 0, 0]}>
        <Box s={[1.1, 0.72, 0.04]} p={[0, 0.36, 0]} c="#d5d9e2" ro={0.4} />
        <mesh position={[0, 0.36, 0.025]}><planeGeometry args={[1.0, 0.62]} /><meshBasicMaterial ref={screen} color="#000000" /></mesh>
      </group>
      {/* desk lamp */}
      <Cyl r={0.2} h={0.06} p={[1.2, 2.6, -0.2]} c="#14182b" />
      <Box s={[0.05, 0.7, 0.05]} p={[1.2, 2.95, -0.2]} r={[0, 0, 0.15]} c="#14182b" />
      <mesh position={[1.1, 3.35, -0.1]} rotation={[0.4, 0, 0.3]}>
        <coneGeometry args={[0.24, 0.3, 20, 1, true]} />
        <meshStandardMaterial ref={cone} color="#c6f432" emissive="#c6f432" emissiveIntensity={0} side={THREE.DoubleSide} />
      </mesh>
      {/* books + mug */}
      <Box s={[0.6, 0.12, 0.45]} p={[0.35, 2.63, 0.4]} c="#e8504a" />
      <Box s={[0.55, 0.12, 0.42]} p={[0.36, 2.75, 0.4]} c="#f7f3ea" />
      <Box s={[0.5, 0.12, 0.4]} p={[0.35, 2.87, 0.4]} c="#1f3fe0" />
      <Cyl r={0.12} h={0.22} p={[-1.4, 2.68, 0.45]} c="#fbf4e6" />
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
  const sky = useMemo(() => canvasTex(256, 320, paintSky), []);
  const glowTex = useMemo(() => canvasTex(256, 256, (g, w, h) => {
    const r = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    r.addColorStop(0, "rgba(255,248,232,1)");
    r.addColorStop(0.4, "rgba(255,236,204,.45)");
    r.addColorStop(1, "rgba(255,236,204,0)");
    g.fillStyle = r;
    g.fillRect(0, 0, w, h);
  }), []);
  const skyMat = useRef<THREE.MeshBasicMaterial>(null);
  const glowMat = useRef<THREE.MeshBasicMaterial>(null);
  const sashL = useRef<THREE.Group>(null);
  const sashR = useRef<THREE.Group>(null);
  const curL = useRef<THREE.Group>(null);
  const curR = useRef<THREE.Group>(null);
  const sun = useRef<THREE.PointLight>(null);
  useFrame(() => {
    const e = env.current;
    if (skyMat.current) skyMat.current.color.setScalar(e.window);
    if (glowMat.current) glowMat.current.opacity = 0.85 * e.flood;
    if (sun.current) sun.current.intensity = 70 * e.flood;
    // casements swing into the room; curtains are pushed aside
    if (sashL.current) sashL.current.rotation.y = -1.75 * e.sash;
    if (sashR.current) sashR.current.rotation.y = 1.75 * e.sash;
    if (curL.current) { curL.current.position.x = -2.0 - 0.4 * e.sash; curL.current.rotation.z = 0.05 * e.sash; }
    if (curR.current) { curR.current.position.x = 2.0 + 0.4 * e.sash; curR.current.rotation.z = -0.05 * e.sash; }
  });
  const x = 9.6, y = 6.0;
  const Sash = ({ r, hinge, dir }: { r: React.RefObject<THREE.Group | null>; hinge: number; dir: 1 | -1 }) => (
    <group ref={r} position={[hinge, 0, 0.13]}>
      <group position={[dir * 0.725, 0, 0]}>
        <Box s={[1.45, 0.09, 0.07]} p={[0, 1.75, 0]} c="#ffffff" ro={0.5} />
        <Box s={[1.45, 0.09, 0.07]} p={[0, -1.75, 0]} c="#ffffff" ro={0.5} />
        <Box s={[0.09, 3.6, 0.07]} p={[-0.68, 0, 0]} c="#ffffff" ro={0.5} />
        <Box s={[0.09, 3.6, 0.07]} p={[0.68, 0, 0]} c="#ffffff" ro={0.5} />
        <Box s={[1.3, 0.05, 0.05]} p={[0, 0.1, 0]} c="#ffffff" ro={0.5} />
        <mesh position={[0, 0, 0]}>
          <planeGeometry args={[1.3, 3.4]} />
          <meshBasicMaterial color="#cfe9ff" transparent opacity={0.12} depthWrite={false} />
        </mesh>
      </group>
    </group>
  );
  return (
    <group position={[x, y, WALL_Z + 0.02]}>
      <Box s={[3.3, 4.0, 0.16]} p={[0, 0, 0]} c="#ffffff" ro={0.5} />
      <mesh position={[0, 0, 0.09]}><planeGeometry args={[2.9, 3.6]} /><meshBasicMaterial ref={skyMat} map={sky} color="#000000" /></mesh>
      <Sash r={sashL} hinge={-1.45} dir={1} />
      <Sash r={sashR} hinge={1.45} dir={-1} />
      <Box s={[3.7, 0.16, 0.5]} p={[0, -2.08, 0.2]} c="#ffffff" ro={0.5} />
      <group ref={curL} position={[-2.0, -0.1, 0.3]}><Soft s={[0.8, 4.4, 0.3]} p={[0, 0, 0]} c="#f6c9d0" r={0.1} /></group>
      <group ref={curR} position={[2.0, -0.1, 0.3]}><Soft s={[0.8, 4.4, 0.3]} p={[0, 0, 0]} c="#f6c9d0" r={0.1} /></group>
      <Box s={[5.2, 0.08, 0.08]} p={[0, 2.25, 0.35]} c="#8a6a48" />
      {/* light pouring in once the window is open */}
      <mesh position={[0, -0.2, 0.55]} renderOrder={5}>
        <planeGeometry args={[11, 11]} />
        <meshBasicMaterial ref={glowMat} map={glowTex} transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>
      <pointLight ref={sun} position={[0, 0, 0.9]} intensity={0} distance={26} decay={1.5} color="#fff1d8" />
    </group>
  );
}

function FloorLamp({ env }: { env: EnvRef }) {
  const shade = useRef<THREE.MeshStandardMaterial>(null);
  const light = useRef<THREE.PointLight>(null);
  useFrame(() => {
    const k = env.current.lamps;
    if (shade.current) shade.current.emissiveIntensity = 0.7 * k;
    if (light.current) light.current.intensity = 2.2 * k;
  });
  return (
    <group position={[6.6, 0, -0.1]}>
      <Cyl r={0.35} h={0.08} p={[0, 0.04, 0]} c="#14182b" />
      <Cyl r={0.03} h={4.6} p={[0, 2.35, 0]} c="#14182b" />
      <mesh position={[0, 4.75, 0]}>
        <cylinderGeometry args={[0.35, 0.55, 0.65, 24, 1, true]} />
        <meshStandardMaterial ref={shade} color="#fff3d6" emissive="#ffe2a8" emissiveIntensity={0} side={THREE.DoubleSide} />
      </mesh>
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

export default function Bedroom({ env }: { env: EnvRef }) {
  const wood = useMemo(() => tile(canvasTex(512, 512, paintWood), ROOM_W / 4, 14), []);
  const paper = useMemo(() => tile(canvasTex(512, 512, paintWallpaper), ROOM_W / 4, WALL_H / 4), []);
  const rug = useMemo(() => canvasTex(512, 512, paintRug), []);
  const posters = useMemo(() => [0, 1, 2].map((v) => canvasTex(256, 340, (g, w, h) => paintPoster(g, w, h, v))), []);

  return (
    <group>
      {/* floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[ROOM_CX, 0, 27]} receiveShadow>
        <planeGeometry args={[ROOM_W, 56]} />
        <meshStandardMaterial map={wood} roughness={0.6} />
      </mesh>

      {/* back wall, painted wainscot, rail, baseboard */}
      <mesh position={[ROOM_CX, WALL_H / 2, WALL_Z - 0.1]} receiveShadow>
        <boxGeometry args={[ROOM_W, WALL_H, 0.2]} />
        <meshStandardMaterial map={paper} roughness={0.95} />
      </mesh>
      <Box s={[ROOM_W, 1.9, 0.06]} p={[ROOM_CX, 0.95, WALL_Z + 0.03]} c="#cfe0ee" ro={0.8} />
      <Box s={[ROOM_W, 0.12, 0.12]} p={[ROOM_CX, 1.92, WALL_Z + 0.05]} c="#ffffff" ro={0.6} />
      <Box s={[ROOM_W, 0.34, 0.1]} p={[ROOM_CX, 0.17, WALL_Z + 0.06]} c="#ffffff" ro={0.6} />
      {/* side walls */}
      <mesh position={[ROOM_X0 - 0.1, WALL_H / 2, 27]} receiveShadow><boxGeometry args={[0.2, WALL_H, 56]} /><meshStandardMaterial color="#f3e2e7" roughness={0.95} /></mesh>
      <mesh position={[ROOM_X1 + 0.1, WALL_H / 2, 27]} receiveShadow><boxGeometry args={[0.2, WALL_H, 56]} /><meshStandardMaterial color="#f3e2e7" roughness={0.95} /></mesh>

      {/* rug in front of the wardrobe (the open door swings over it) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[1.0, 0.025, 5.6]} scale={[1, 0.74, 1]} receiveShadow>
        <circleGeometry args={[4.6, 64]} />
        <meshStandardMaterial map={rug} roughness={0.95} />
      </mesh>

      <Bed />
      <Nightstand env={env} />
      <Desk env={env} />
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
      <FloorLamp env={env} />
    </group>
  );
}
