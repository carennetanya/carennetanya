"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { Html, useCursor } from "@react-three/drei";
import CameraRig from "./CameraRig";
import Wardrobe from "./Wardrobe";
import Bedroom from "./Bedroom";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import Prologue from "./Prologue";
import City from "./City";
import Christmas from "./Christmas";
import { SECTIONS, createEnv, type Env, type Handoff, type IntroState, type SectionKey } from "@/lib/types";

const WINDOW_X = 9.6;

const LABELS: Record<SectionKey, { at: [number, number, number]; text: string }> = {
  about: { at: [1.7, 3.5, 2.0], text: "About" },
  skills: { at: [0.02, 2.6, 0.8], text: "Skills" },
  work: { at: [0, 1.32, 0.9], text: "Selected work" },
  contact: { at: [0.55, 0.85, 0.9], text: "Contact" },
};

/** Canvas textures use the display fonts, so wait for them (bounded) before painting. */
function useFonts() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let alive = true;
    const loads = Promise.all([
      document.fonts.load("40px 'Rozha One'"),
      document.fonts.load("40px 'Space Mono'"),
      document.fonts.load("italic 500 100px 'Cormorant Garamond'"),
      document.fonts.load("italic 500 40px 'Cormorant Garamond'"),
    ]).catch(() => {});
    Promise.race([loads, new Promise((r) => setTimeout(r, 1500))]).then(() => alive && setReady(true));
    return () => { alive = false; };
  }, []);
  return ready;
}

/** Moonlight (or sunlight, in Real time mode by day) inside the room, raised from nothing by the shared state. */
function LightRig({ env }: { env: { current: Env } }) {
  const hemi = useRef<THREE.HemisphereLight>(null);
  const moon = useRef<THREE.DirectionalLight>(null);
  const fill = useRef<THREE.PointLight>(null);
  const c = useMemo(() => ({
    skyN: new THREE.Color("#8aa0e6"), skyD: new THREE.Color("#cfe4ff"),
    gndN: new THREE.Color("#3a2f4d"), gndD: new THREE.Color("#8a7a68"),
    sunN: new THREE.Color("#a9bcff"), sunD: new THREE.Color("#fff0d4"),
  }), []);
  useFrame(() => {
    const e = env.current, d = e.day, s = e.sun;
    if (hemi.current) {
      hemi.current.intensity = d * (0.5 + 1.1 * s);
      hemi.current.color.copy(c.skyN).lerp(c.skyD, s);
      hemi.current.groundColor.copy(c.gndN).lerp(c.gndD, s);
    }
    if (moon.current) {
      moon.current.intensity = d * (0.75 + 1.5 * s);
      moon.current.color.copy(c.sunN).lerp(c.sunD, s);
    }
    if (fill.current) fill.current.intensity = 1.6 * d * (1 - 0.5 * s);
  });
  return (
    <>
      <color attach="background" args={["#000000"]} />
      <hemisphereLight ref={hemi} args={["#8aa0e6", "#3a2f4d", 0]} />
      <directionalLight
        ref={moon}
        color="#a9bcff"
        position={[-4, 9, 9]}
        intensity={0}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-16}
        shadow-camera-right={18}
        shadow-camera-top={14}
        shadow-camera-bottom={-8}
        shadow-camera-near={1}
        shadow-camera-far={60}
        shadow-bias={-0.0006}
      />
      <pointLight ref={fill} position={[0, 3.2, 0.3]} intensity={0} distance={5.5} decay={1.4} color="#ffe6c2" />
    </>
  );
}

/** Eases the time of day and the Christmas state toward whatever the buttons ask for. */
function TimeDriver({ env, sun, xmas }: { env: { current: Env }; sun: number; xmas: boolean }) {
  const target = useRef({ sun, xmas: xmas ? 1 : 0 });
  target.current.sun = sun;
  target.current.xmas = xmas ? 1 : 0;
  useFrame((_, dt) => {
    const e = env.current, t = target.current;
    const k = 1 - Math.exp(-dt * 1.8);
    e.sun += (t.sun - e.sun) * k;
    e.xmas += (t.xmas - e.xmas) * (1 - Math.exp(-dt * 2.6));
    if (Math.abs(e.sun - t.sun) < 0.002) e.sun = t.sun;
    if (Math.abs(e.xmas - t.xmas) < 0.002) e.xmas = t.xmas;
  });
  return null;
}

function Hover({ on }: { on: boolean }) {
  useCursor(on);
  return null;
}

export default function LockerScene({ go, focus, onPick, onIntroDone, onPhase, sun, xmas }: {
  go: boolean; focus: SectionKey | null; onPick: (k: SectionKey) => void; onIntroDone: () => void;
  onPhase: () => void; sun: number; xmas: boolean;
}) {
  const env = useRef<Env>(createEnv());
  // direct links (#about ...) and reduced motion skip the dark prologue
  const skip = useMemo(
    () => window.location.hash.length > 1 || window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    [],
  );
  const fontsReady = useFonts();
  const intro = useRef<IntroState>({ start: -1 });
  const handoff = useRef<Handoff>({ look: null, skip: false });
  const [hover, setHover] = useState<SectionKey | null>(null);
  const [idle, setIdle] = useState(false);
  const active = idle && focus === null;
  // jewelry box and storage box lids: swing open first, then the panel opens
  const [lidK, setLidK] = useState<SectionKey | null>(null);
  const lidTimer = useRef<number>(0);
  useEffect(() => { if (focus === null) setLidK(null); }, [focus]);
  useEffect(() => () => window.clearTimeout(lidTimer.current), []);
  const pick = (k: SectionKey) => {
    if ((k === "skills" || k === "work") && focus === null) {
      if (lidTimer.current) return;
      setLidK(k);
      lidTimer.current = window.setTimeout(() => { lidTimer.current = 0; onPick(k); }, 950);
    } else {
      onPick(k);
    }
  };
  const lids = { skills: lidK === "skills" || focus === "skills", work: lidK === "work" || focus === "work" };

  return (
    <div id="scene" aria-label="3D open wardrobe. Use the labels or the menu to open each section.">
      <Canvas
        shadows
        flat
        dpr={[1, 2]}
        camera={{ fov: 32, near: 0.1, far: 600, position: [WINDOW_X, 13, -63] }}
      >
        <LightRig env={env} />
        <TimeDriver env={env} sun={sun} xmas={xmas} />

        <CameraRig
          go={go}
          focus={focus}
          intro={intro}
          handoff={handoff}
          onDone={() => { setIdle(true); onIntroDone(); }}
        />
        {fontsReady && (
          <>
            <Bedroom env={env} />
            <City env={env} />
            <Christmas env={env} />
            <Prologue env={env} handoff={handoff} ready={fontsReady} skip={skip} onPhase={onPhase} />
            <Wardrobe intro={intro} active={active} hover={hover} setHover={setHover} onPick={pick} lids={lids} />
            <Hover on={active && hover !== null} />
            {SECTIONS.map((k) => (
              <Html key={k} position={LABELS[k].at} center zIndexRange={[10, 0]}>
                <button
                  className={"lab" + (hover === k ? " hov" : "")}
                  style={{ opacity: active ? 1 : 0, pointerEvents: active ? "auto" : "none" }}
                  tabIndex={active ? 0 : -1}
                  onClick={() => pick(k)}
                  onMouseEnter={() => setHover(k)}
                  onMouseLeave={() => setHover(null)}
                >
                  {LABELS[k].text}
                </button>
              </Html>
            ))}
          </>
        )}
      </Canvas>
      <div className="hint" style={{ opacity: active ? 0.55 : 0 }}>Tap an object in the wardrobe</div>
    </div>
  );
}
