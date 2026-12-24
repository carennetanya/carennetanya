"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { shouldSkipIntro } from "@/lib/intro";
import { sfx, unlockSound, wantAmbient, type Engine } from "@/lib/sfx";
import Face from "./Face";

const IntroWorld = dynamic(() => import("./IntroWorld"), { ssr: false });

// moments of the intro (seconds), kept in step with IntroWorld
const T_GREEN = 23.3;
const CUES: { t: number; run: (e: Engine) => void }[] = [
  { t: 11.6, run: (e) => e.whoosh(9) }, // the descent
  { t: 19.1, run: (e) => e.red() }, // the red lamp
  { t: 21.8, run: (e) => e.yellow() },
  { t: T_GREEN, run: (e) => { e.green(); wantAmbient(false); } }, // green: the song takes over
  ...Array.from({ length: 8 }, (_, i) => ({ t: 23.8 + (1.6 * i) / 7, run: (e: Engine) => e.bauble(i) })), // ornaments on the C
  { t: 25.5, run: (e) => e.finale() },
  { t: 26.0, run: (e) => e.shimmer() }, // the closing flash
];

// the words floating in the clouds: [start, end, text]; each letter pops in with a jelly bounce
const MSGS: [number, number, string][] = [
  [0.9, 3.2, "hi there!"],
  [3.5, 5.8, "I'm Caren"],
  [6.1, 8.6, "come take a look around"],
  [8.9, 11.4, "and enjoy my projects"],
];
const OUT = 0.5; // seconds a message spends popping away before the next one

/**
 * The opening scene, drawn entirely with code (see IntroWorld), with its sound synthesised in lib/sfx.
 * When it ends, a green-white glow fills the screen and this layer fades away, so the camera move into
 * the room starts right behind it. `onDone` starts that move; `onSong` starts The Christmas Song
 * (at the green light, or at once when the intro is skipped).
 */
export default function Intro({ onDone, onSong }: { onDone: () => void; onSong: () => void }) {
  const [leaving, setLeaving] = useState(false);
  const [gone, setGone] = useState(false);
  const [skipped, setSkipped] = useState<boolean | null>(null);
  const [fixedT, setFixedT] = useState<number | null>(null);
  const [msg, setMsg] = useState(-1); // 2 * index (showing) or 2 * index + 1 (leaving), -1 = none
  // "face": sad face waiting for a tap, "happy": smiling (sound starting), "sky": the night-sky scene is playing
  const [stage, setStage] = useState<"face" | "happy" | "out" | "sky">("face");
  const [faceGone, setFaceGone] = useState(false);
  const flash = useRef<HTMLDivElement>(null);
  const doneRef = useRef(false);
  const fired = useRef(0);
  const songRef = useRef(false);

  const startSong = useCallback(() => {
    if (songRef.current) return;
    songRef.current = true;
    onSong();
  }, [onSong]);

  const finish = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    setLeaving(true);
    wantAmbient(false);
    startSong();
    onDone();
    window.setTimeout(() => setGone(true), 1700);
  }, [onDone, startSong]);

  useEffect(() => {
    if (shouldSkipIntro()) { doneRef.current = true; setSkipped(true); setGone(true); onDone(); startSong(); return; }
    setSkipped(false);
    wantAmbient(true);
    // ?introT=12 freezes the scene at that second (handy for checking a moment of the animation)
    const q = new URLSearchParams(window.location.search).get("introT");
    if (q !== null && !Number.isNaN(Number(q))) { setFixedT(Number(q)); setStage("sky"); setFaceGone(true); }
    return () => wantAmbient(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onFlash = useCallback((v: number) => {
    if (flash.current) flash.current.style.opacity = String(v);
  }, []);

  // called every frame with the intro clock: fires the sound cues as their moments pass
  const onTime = useCallback((T: number) => {
    let m = -1;
    for (let i = 0; i < MSGS.length; i++) if (T >= MSGS[i][0] && T < MSGS[i][1]) m = T >= MSGS[i][1] - OUT ? i * 2 + 1 : i * 2;
    setMsg((cur) => (cur === m ? cur : m));
    if (fixedT !== null) return;
    while (fired.current < CUES.length && T >= CUES[fired.current].t) {
      const c = CUES[fired.current++];
      const e = sfx();
      if (e && T - c.t < 1.2) c.run(e);
    }
    if (T >= T_GREEN) startSong();
  }, [fixedT, startSong]);

  // the tap: smile, start the sound (a tap is what lets browsers play audio), then fade into the sky
  const tap = useCallback(() => {
    if (stage !== "face") return;
    setStage("happy");
    unlockSound();
    window.setTimeout(() => sfx()?.hello(), 120);
    window.setTimeout(() => setStage("out"), 1100); // the face and its light fade away into black
    window.setTimeout(() => setStage("sky"), 2100); // then the night sky fades in from the black
    window.setTimeout(() => setFaceGone(true), 4300);
  }, [stage]);

  if (gone) return null;

  return (
    <div className={"intro" + (leaving ? " leaving" : "")} role="region" aria-label="Intro animation">
      {skipped === false && <IntroWorld fixedT={fixedT} play={stage === "sky"} onFlash={onFlash} onEnd={finish} onTime={onTime} />}
      <div ref={flash} className="introflash" aria-hidden="true" />
      {msg >= 0 && (
        <div className="introtxt" aria-hidden="true">
          <p key={msg >> 1} className={(msg & 1 ? "out" : "") + (MSGS[msg >> 1][2].length > 12 ? " long" : "")}>
            {MSGS[msg >> 1][2].split(" ").map((w, wi, arr) => (
              <span className="w" key={wi}>
                {[...w].map((ch, ci) => {
                  const n = arr.slice(0, wi).join(" ").length + ci;
                  return <span className="l" key={ci} style={{ animationDelay: `${n * 0.045}s` }}>{ch}</span>;
                })}
              </span>
            ))}
          </p>
        </div>
      )}
      {skipped === false && !faceGone && (
        <div className={"introface" + (stage === "out" || stage === "sky" ? " out" : "") + (stage === "sky" ? " fading" : "")}>
          <Face happy={stage !== "face"} onTap={tap} />
        </div>
      )}
      <div className="introbar">
        <span />
        <button className="introbtn" onPointerDown={(e) => e.stopPropagation()} onClick={finish}>Skip <span aria-hidden="true">›</span></button>
      </div>
    </div>
  );
}
