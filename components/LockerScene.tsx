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
import { SECTIONS, createEnv, type Env, type Handoff, type IntroState, type SectionKey } from "@/lib/types";

const WINDOW_X = 9.6;

const LABELS: Record<SectionKey, { at: [number, number, number]; text: string }> = {
  about: { at: [-0.4, 3.9, 0.9], text: "About" },
  skills: { at: [0.02, 2.6, 0.8], text: "Skills" },
  work: { at: [0, 1.32, 0.9], text: "Selected work" },
  contact: { at: [0.55, 0.82, 0.9], text: "Contact" },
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

/** Moonlight inside the room, raised from nothing by the shared lighting state. The sky is a dome (see City). */
function LightRig({ env }: { env: { current: Env } }) {
  const hemi = useRef<THREE.HemisphereLight>(null);
  const moon = useRef<THREE.DirectionalLight>(null);
  const fill = useRef<THREE.PointLight>(null);
  useFrame(() => {
    const d = env.current.day;
    if (hemi.current) hemi.current.intensity = 0.5 * d;
    if (moon.current) moon.current.intensity = 0.75 * d;
    if (fill.current) fill.current.intensity = 1.6 * d;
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

function Hover({ on }: { on: boolean }) {
  useCursor(on);
  return null;
}

export default function LockerScene({ go, focus, onPick, onIntroDone, onPhase }: {
  go: boolean; focus: SectionKey | null; onPick: (k: SectionKey) => void; onIntroDone: () => void;
  onPhase: () => void;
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

  return (
    <div id="scene" aria-label="3D open wardrobe. Use the labels or the menu to open each section.">
      <Canvas
        shadows
        flat
        dpr={[1, 2]}
        camera={{ fov: 32, near: 0.1, far: 600, position: [WINDOW_X, 13, -63] }}
      >
        <LightRig env={env} />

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
            <Prologue env={env} handoff={handoff} ready={fontsReady} skip={skip} onPhase={onPhase} />
            <Wardrobe intro={intro} active={active} hover={hover} setHover={setHover} onPick={onPick} />
            <Hover on={active && hover !== null} />
            {SECTIONS.map((k) => (
              <Html key={k} position={LABELS[k].at} center zIndexRange={[10, 0]}>
                <button
                  className={"lab" + (hover === k ? " hov" : "")}
                  style={{ opacity: active ? 1 : 0, pointerEvents: active ? "auto" : "none" }}
                  tabIndex={active ? 0 : -1}
                  onClick={() => onPick(k)}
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