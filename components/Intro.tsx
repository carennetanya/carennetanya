"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { shouldSkipIntro } from "@/lib/intro";
import { sfx, unlockSound, wantAmbient } from "@/lib/sfx";
import Face from "./Face";

const IntroWorld = dynamic(() => import("./IntroWorld"), { ssr: false });

// the words floating in the clouds: [start, end, text]; each letter pops in with a jelly bounce
const MSGS: [number, number, string][] = [
  [0.9, 3.2, "hi there!"],
  [3.5, 5.8, "I'm Caren"],
  [6.1, 8.6, "come take a look around"],
  [8.9, 99999, "and enjoy my projects"],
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
  const [ready, setReady] = useState(false); // the last line is in: show "Let's go!"
  const flash = useRef<HTMLDivElement>(null);
  const doneRef = useRef(false);
  const fired = useRef(0);
  const songRef = useRef(false);
  const goRef = useRef(false);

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

  // "Let's go!": a soft green-white glow fills the screen, the song starts, and the room is behind it
  const go = useCallback(() => {
    if (doneRef.current || goRef.current) return;
    goRef.current = true;
    unlockSound();
    sfx()?.shimmer();
    startSong();
    if (flash.current) { flash.current.style.transition = "opacity .6s ease"; flash.current.style.opacity = "1"; }
    window.setTimeout(() => finish(), 650);
  }, [finish, startSong]);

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

  // called every frame with the intro clock: fires the sound cues as their moments pass
  const onTime = useCallback((T: number) => {
    let m = -1;
    for (let i = 0; i < MSGS.length; i++) if (T >= MSGS[i][0] && T < MSGS[i][1]) m = T >= MSGS[i][1] - OUT ? i * 2 + 1 : i * 2;
    setMsg((cur) => (cur === m ? cur : m));
    if (T >= 11.0) setReady(true);
  }, []);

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
      {skipped === false && <IntroWorld fixedT={fixedT} play={stage === "sky"} onTime={onTime} />}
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
      {ready && !leaving && (
        <div className="introgo"><button type="button" onClick={go}>Let&apos;s go! <span aria-hidden="true">&rarr;</span></button></div>
      )}
      <div className="introbar">
        <span />
        <button className="introbtn" onPointerDown={(e) => e.stopPropagation()} onClick={finish}>Skip <span aria-hidden="true">›</span></button>
      </div>
    </div>
  );
}