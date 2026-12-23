"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { shouldSkipIntro } from "@/lib/intro";

/** Credit for the intro animation (shown small under the video). Set to "" to hide it. */
const CREDIT = "Animation · 梦见两只电子喵";

/**
 * Full-screen intro video that plays before the wardrobe room. It starts muted (browsers
 * block sound until a tap), has a sound button and Skip, and hands over to the 3D scene when
 * it ends: `onDone` starts the camera move while this layer fades away.
 */
export default function Intro({ onDone }: { onDone: () => void }) {
  const main = useRef<HTMLVideoElement>(null);
  const back = useRef<HTMLVideoElement>(null);
  const [leaving, setLeaving] = useState(false);
  const [gone, setGone] = useState(false);
  const [muted, setMuted] = useState(true);
  const [needsTap, setNeedsTap] = useState(false);
  const doneRef = useRef(false);

  const finish = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    setLeaving(true);
    onDone();
    // let the sound trail off instead of cutting
    const v = main.current;
    if (v && !v.muted) {
      const id = window.setInterval(() => {
        v.volume = Math.max(0, v.volume - 0.12);
        if (v.volume <= 0.01) { window.clearInterval(id); v.pause(); }
      }, 90);
    }
    window.setTimeout(() => setGone(true), 1500);
  }, [onDone]);

  // direct links (#about ...) and reduced motion skip the video
  useEffect(() => {
    if (shouldSkipIntro()) { doneRef.current = true; setGone(true); onDone(); return; }
    const v = main.current;
    if (!v) return;
    const start = () => {
      v.play().then(() => back.current?.play().catch(() => {})).catch(() => setNeedsTap(true));
    };
    start();
    // if the video cannot play at all, never leave the visitor on a black screen
    const guard = window.setTimeout(() => { if (v.currentTime < 0.2 && !needsTapRef.current) finish(); }, 9000);
    return () => window.clearTimeout(guard);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const needsTapRef = useRef(false);
  needsTapRef.current = needsTap;

  if (gone) return null;

  const toggleSound = () => {
    const v = main.current;
    if (!v) return;
    v.muted = !v.muted;
    if (!v.muted) v.volume = 1;
    setMuted(v.muted);
  };
  const tapToPlay = () => {
    const v = main.current;
    if (!v) return;
    v.play().then(() => { setNeedsTap(false); back.current?.play().catch(() => {}); }).catch(() => finish());
  };

  return (
    <div className={"intro" + (leaving ? " leaving" : "")} role="region" aria-label="Intro animation">
      <video ref={back} className="introbg" poster="/intro-poster.jpg" muted playsInline preload="auto" aria-hidden="true" tabIndex={-1}>
        <source src="/intro.mp4" type='video/mp4; codecs="avc1.64001f,mp4a.40.2"' />
        <source src="/intro.webm" type='video/webm; codecs="vp9,opus"' />
</video>
      <div className="introframe">
        <video
          ref={main}
          poster="/intro-poster.jpg"
          muted
          playsInline
          preload="auto"
          onEnded={finish}
          onTimeUpdate={(e) => { const v = e.currentTarget; if (v.duration && v.duration - v.currentTime < 0.45) finish(); }}
        >
          <source src="/intro.mp4" type='video/mp4; codecs="avc1.64001f,mp4a.40.2"' />
          <source src="/intro.webm" type='video/webm; codecs="vp9,opus"' onError={finish} />
        </video>
        {needsTap && (
          <button className="introplay" onClick={tapToPlay} aria-label="Play intro">
            <svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor" /></svg>
          </button>
        )}
      </div>
      {CREDIT && <div className="introcredit">{CREDIT}</div>}
      <div className="introbar">
        <button className="introbtn" onClick={toggleSound} aria-pressed={!muted} aria-label={muted ? "Turn sound on" : "Turn sound off"}>
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor" />
            {muted ? <path d="M17 9l5 6M22 9l-5 6" /> : <path d="M16.5 8.5a5 5 0 010 7M19 6a9 9 0 010 12" />}
          </svg>
          <span>{muted ? "Sound off" : "Sound on"}</span>
        </button>
        <button className="introbtn" onClick={finish}>Skip <span aria-hidden="true">›</span></button>
      </div>
    </div>
  );
}
