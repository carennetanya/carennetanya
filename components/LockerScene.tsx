"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { Html, useCursor } from "@react-three/drei";
import CameraRig from "./CameraRig";
import Wardrobe, { type FolderKey } from "./Wardrobe";
import Bedroom from "./Bedroom";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { shouldSkipIntro } from "@/lib/intro";
import City from "./City";
import Christmas from "./Christmas";
import { SECTIONS, createEnv, roomK, type Env, type Handoff, type IntroState, type SectionKey } from "@/lib/types";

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
function LightRig({ env, lite }: { env: { current: Env }; lite: boolean }) {
  const hemi = useRef<THREE.HemisphereLight>(null);
  const moon = useRef<THREE.DirectionalLight>(null);
  const fill = useRef<THREE.PointLight>(null);
  const c = useMemo(() => ({
    skyN: new THREE.Color("#9db0f0"), skyD: new THREE.Color("#cfe4ff"),
    gndN: new THREE.Color("#5a4a66"), gndD: new THREE.Color("#8a7a68"),
    sunN: new THREE.Color("#a9bcff"), sunD: new THREE.Color("#fff0d4"),
  }), []);
  useFrame(() => {
    const e = env.current, s = e.sun, d = e.day * roomK(e);
    if (hemi.current) {
      hemi.current.intensity = d * (1.15 + 0.9 * s);
      hemi.current.color.copy(c.skyN).lerp(c.skyD, s);
      hemi.current.groundColor.copy(c.gndN).lerp(c.gndD, s);
    }
    if (moon.current) {
      moon.current.intensity = d * (1.3 + 1.2 * s);
      moon.current.color.copy(c.sunN).lerp(c.sunD, s);
    }
    if (fill.current) fill.current.intensity = 3.4 * d * (1 - 0.5 * s);
  });
  return (
    <>
      <color attach="background" args={["#000000"]} />
      <hemisphereLight ref={hemi} args={["#9db0f0", "#5a4a66", 0]} />
      <directionalLight
        ref={moon}
        color="#a9bcff"
        position={[-4, 9, 9]}
        intensity={0}
        castShadow
        shadow-mapSize={lite ? [1024, 1024] : [2048, 2048]}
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
function TimeDriver({ env, sun, xmas, lamps }: { env: { current: Env }; sun: number; xmas: boolean; lamps: Lamps }) {
  const target = useRef({ sun, xmas: xmas ? 1 : 0, lamps });
  target.current.lamps = lamps;
  target.current.sun = sun;
  target.current.xmas = xmas ? 1 : 0;
  useFrame((_, dt) => {
    const e = env.current, t = target.current;
    const k = 1 - Math.exp(-dt * 1.8);
    e.sun += (t.sun - e.sun) * k;
    e.xmas += (t.xmas - e.xmas) * (1 - Math.exp(-dt * 2.6));
    if (Math.abs(e.sun - t.sun) < 0.002) e.sun = t.sun;
    if (Math.abs(e.xmas - t.xmas) < 0.002) e.xmas = t.xmas;
    const kl = 1 - Math.exp(-dt * 4.5);
    e.ln += ((t.lamps.n ? 1 : 0) - e.ln) * kl;
    e.lf += ((t.lamps.f ? 1 : 0) - e.lf) * kl;
    e.ld += ((t.lamps.d ? 1 : 0) - e.ld) * kl;
    e.lit = (e.ln + e.lf + e.ld) / 3;
  });
  return null;
}

export type Lamps = { n: boolean; f: boolean; d: boolean };
const LAMP_NAMES: Record<keyof Lamps, string> = { n: "Nightstand lamp", f: "Floor lamp", d: "Desk lamp" };

function Hover({ on }: { on: boolean }) {
  useCursor(on);
  return null;
}

export default function LockerScene({ go, focus, onPick, onIntroDone, sun, xmas, workLive, onFolder, chosenFolder, screenView, onPlugged, onScreen }: {
  go: boolean; focus: SectionKey | null; onPick: (k: SectionKey) => void; onIntroDone: () => void;
  workLive: boolean; onFolder: (k: FolderKey) => void; chosenFolder: FolderKey | null;
  screenView: boolean; onPlugged: () => void; onScreen: () => void;
  sun: number; xmas: boolean;
}) {
  // the room is lit and the windows are open from the start; the intro video covers the screen meanwhile
  const env = useRef<Env>({ ...createEnv(), world: 1, lamps: 1, bulbs: 1, day: 1, sash: 1, flood: 0 });
  const fontsReady = useFonts();
  const intro = useRef<IntroState>({ start: -1 });
  // where the camera begins once the video ends (just inside the window, looking at the wardrobe)
  const handoff = useRef<Handoff>({ look: [0.8, 3.0, 0], skip: shouldSkipIntro() });
  const [hover, setHover] = useState<SectionKey | null>(null);
  // phones and tablets: a lighter renderer (lower pixel ratio, smaller shadow map, no MSAA)
  const [lite] = useState(() => typeof window !== "undefined" && (window.innerWidth < 900 || window.matchMedia("(pointer: coarse)").matches));
  // three lamps light the room; the room starts dark and the visitor switches them on
  const [lamps, setLamps] = useState<Lamps>({ n: false, f: false, d: false });
  const [touched, setTouched] = useState(false);
  const toggle = (k: keyof Lamps) => { setTouched(true); setLamps((l) => ({ ...l, [k]: !l[k] })); };
  const [idle, setIdle] = useState(false);
  const active = idle && focus === null;
  // the jewelry box (Skills) flies to the desk; a flash drive inside plugs into the laptop on a tap
  const [landed, setLanded] = useState(false);
  const [driveGo, setDriveGo] = useState(false);
  const [plugged, setPlugged] = useState(false);
  useEffect(() => { if (focus !== "skills") { setLanded(false); setDriveGo(false); setPlugged(false); } }, [focus]);
  const pick = onPick;
  const skillsIO = {
    landed: landed && focus === "skills", go: driveGo, plugged, screenView,
    onDrive: () => setDriveGo(true),
    onPlugged: () => { setPlugged(true); onPlugged(); },
    onScreen,
  };

  return (
    <div id="scene" aria-label="3D open wardrobe. Use the labels or the menu to open each section.">
      <Canvas
        shadows
        flat
        frameloop={go ? "always" : "demand"}
        dpr={lite ? [1, 1.25] : [1, 2]}
        gl={{ antialias: !lite, powerPreference: "high-performance" }}
        camera={{ fov: 32, near: 0.1, far: 600, position: [15, 12.6, 15] }}
      >
        <LightRig env={env} lite={lite} />
        <TimeDriver env={env} sun={sun} xmas={xmas} lamps={lamps} />

        <CameraRig
          go={go}
          focus={focus}
          screenView={screenView && focus === "skills"}
          intro={intro}
          handoff={handoff}
          onDone={() => { setIdle(true); onIntroDone(); }}
        />
        {fontsReady && (
          <>
            <Bedroom env={env} lamps={lamps} onLamp={toggle} skills={skillsIO} />
            <City env={env} />
            <Christmas env={env} />
            <Wardrobe intro={intro} active={active} hover={hover} setHover={setHover} onPick={pick} skillsOut={focus === "skills"} onSkillsLid={setLanded} workOut={focus === "work"} workLive={workLive} onFolder={onFolder} chosenFolder={chosenFolder} />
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
      <div className={"lamps" + (go && (idle || focus !== null) ? " show" : "") + (touched ? "" : " nudge")} role="group" aria-label="Lights">
        {(Object.keys(LAMP_NAMES) as (keyof Lamps)[]).map((k) => (
          <button key={k} className={"lampbtn" + (lamps[k] ? " on" : "")} aria-pressed={lamps[k]} aria-label={LAMP_NAMES[k]} title={LAMP_NAMES[k]} onClick={() => toggle(k)}>
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
              <path d="M9 21h6M10 18h4M12 3a6 6 0 0 0-3.6 10.8c.6.5 1 1.2 1 2v.2h5.2v-.2c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z" fill={lamps[k] ? "#ffd24a" : "none"} stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        ))}
        <span className="lamptxt">{touched ? "lights" : "turn on the lights"}</span>
      </div>
      <div className="hint" style={{ opacity: focus === "skills" && landed && !driveGo ? 0.95 : 0 }}>Tap the flash drive</div>
      <div className="hint" style={{ opacity: active ? 0.55 : 0 }}>Tap an object in the wardrobe</div>
    </div>
  );
}
