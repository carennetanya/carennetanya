"use client";

import { useEffect, useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { Html, useCursor } from "@react-three/drei";
import CameraRig from "./CameraRig";
import Locker from "./Locker";
import { SECTIONS, type IntroState, type SectionKey } from "@/lib/types";

const LABELS: Record<SectionKey, { at: [number, number, number]; text: string }> = {
  about: { at: [-0.4, 3.9, 0.9], text: "About" },
  skills: { at: [0.02, 2.6, 0.8], text: "Skills" },
  work: { at: [0, 1.32, 0.9], text: "Selected work" },
  contact: { at: [0.55, 0.52, 0.9], text: "Contact" },
};

/** Canvas textures use the display fonts, so wait for them (bounded) before painting. */
function useFonts() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let alive = true;
    const loads = Promise.all([
      document.fonts.load("40px 'Rozha One'"),
      document.fonts.load("40px 'Space Mono'"),
    ]).catch(() => {});
    Promise.race([loads, new Promise((r) => setTimeout(r, 1500))]).then(() => alive && setReady(true));
    return () => { alive = false; };
  }, []);
  return ready;
}

function Hover({ on }: { on: boolean }) {
  useCursor(on);
  return null;
}

export default function LockerScene({ go, focus, onPick, onIntroDone }: {
  go: boolean; focus: SectionKey | null; onPick: (k: SectionKey) => void; onIntroDone: () => void;
}) {
  const fontsReady = useFonts();
  const intro = useRef<IntroState>({ start: -1 });
  const [hover, setHover] = useState<SectionKey | null>(null);
  const [idle, setIdle] = useState(false);
  const active = idle && focus === null;

  return (
    <div id="scene" aria-label="3D open locker. Use the labels or the menu to open each section.">
      <Canvas
        shadows
        flat
        dpr={[1, 2]}
        camera={{ fov: 32, near: 0.1, far: 200, position: [-30, 60, 40] }}
      >
        <hemisphereLight args={["#ffffff", "#b4c6e0", 1.7]} />
        <directionalLight
          position={[-4, 9, 9]}
          intensity={2.2}
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-camera-left={-12}
          shadow-camera-right={12}
          shadow-camera-top={12}
          shadow-camera-bottom={-5}
          shadow-camera-near={1}
          shadow-camera-far={40}
          shadow-bias={-0.0006}
        />
        <pointLight position={[0, 3.2, 0.3]} intensity={4} distance={5} decay={1.4} color="#fff0dc" />
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[80, 40]} />
          <shadowMaterial opacity={0.16} />
        </mesh>

        <CameraRig
          go={go && fontsReady}
          focus={focus}
          intro={intro}
          onDone={() => { setIdle(true); onIntroDone(); }}
        />
        {fontsReady && (
          <>
            <Locker intro={intro} active={active} hover={hover} setHover={setHover} onPick={onPick} />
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
      <div className="hint" style={{ opacity: active ? 0.55 : 0 }}>Tap an object in the locker</div>
    </div>
  );
}
