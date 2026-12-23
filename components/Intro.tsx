"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { shouldSkipIntro } from "@/lib/intro";
import { sfx, unlockSound, setMuted, type Engine } from "@/lib/sfx";

const IntroWorld = dynamic(() => import("./IntroWorld"), { ssr: false });

// moments of the intro (seconds), kept in step with IntroWorld
const T_GREEN = 23.3;
const CUES: { t: number; run: (e: Engine) => void }[] = [
  { t: 11.6, run: (e) => e.whoosh(9) }, // the descent
  { t: 19.1, run: (e) => e.red() }, // the red lamp
  { t: 21.8, run: (e) => e.yellow() },
  { t: T_GREEN, run: (e) => { e.green(); e.stopAmbient(3); } }, // green: the song takes over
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

const SoundIcon = ({ state }: { state: "idle" | "on" | "muted" }) => (
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor" stroke="none" />
    {state === "on" && <path d="M15.5 9a4 4 0 010 6M18 6.5a7.5 7.5 0 010 11" />}
    {state !== "on" && <path d="M16 9.5l5 5M21 9.5l-5 5" />}
  </svg>
);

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
  const [snd, setSnd] = useState<"idle" | "on" | "muted">("idle");
  const flash = useRef<HTMLDivElement>(null);
  const doneRef = useRef(false);
  const lastT = useRef(0);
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
    sfx()?.stopAmbient(1.5);
    startSong();
    onDone();
    window.setTimeout(() => setGone(true), 1700);
  }, [onDone, startSong]);

  useEffect(() => {
    if (shouldSkipIntro()) { doneRef.current = true; setSkipped(true); setGone(true); onDone(); startSong(); return; }
    setSkipped(false);
    // ?introT=12 freezes the scene at that second (handy for checking a moment of the animation)
    const q = new URLSearchParams(window.location.search).get("introT");
    if (q !== null && !Number.isNaN(Number(q))) setFixedT(Number(q));
    return () => sfx()?.stopAmbient(0.3);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onFlash = useCallback((v: number) => {
    if (flash.current) flash.current.style.opacity = String(v);
  }, []);

  // called every frame with the intro clock: fires the sound cues as their moments pass
  const onTime = useCallback((T: number) => {
    lastT.current = T;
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

  // sound can only start from a gesture: the pill, or a tap anywhere on the intro
  const enable = useCallback(() => {
    const e = unlockSound();
    if (!e) return;
    setMuted(false);
    setSnd("on");
    if (lastT.current < T_GREEN) e.startAmbient();
  }, []);
  const toggle = () => {
    if (snd === "idle") enable();
    else if (snd === "on") { setMuted(true); setSnd("muted"); }
    else { setMuted(false); setSnd("on"); }
  };

  if (gone) return null;

  return (
    <div className={"intro" + (leaving ? " leaving" : "")} role="region" aria-label="Intro animation"
      onPointerDown={() => { if (snd === "idle") enable(); }}>
      {skipped === false && <IntroWorld fixedT={fixedT} onFlash={onFlash} onEnd={finish} onTime={onTime} />}
      <div className="introblack" aria-hidden="true" />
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
      <div className="introbar">
        <button className={"introbtn snd" + (snd === "idle" ? " hint" : "")} onPointerDown={(e) => e.stopPropagation()} onClick={(e) => { e.stopPropagation(); toggle(); }}
          aria-label={snd === "on" ? "Mute sound" : snd === "muted" ? "Unmute sound" : "Turn sound on"}>
          <SoundIcon state={snd} />
          <span>{snd === "idle" ? "Tap for sound" : snd === "on" ? "Sound on" : "Muted"}</span>
        </button>
        <button className="introbtn" onPointerDown={(e) => e.stopPropagation()} onClick={finish}>Skip <span aria-hidden="true">›</span></button>
      </div>
    </div>
  );
}
