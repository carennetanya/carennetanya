"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { shouldSkipIntro } from "@/lib/intro";

const IntroWorld = dynamic(() => import("./IntroWorld"), { ssr: false });

/**
 * The opening scene, drawn entirely with code (see IntroWorld). When it ends, a green-white glow
 * fills the screen and this layer fades away, so the camera move into the room starts right
 * behind it. `onDone` starts that move. Skip jumps straight there.
 */
export default function Intro({ onDone }: { onDone: () => void }) {
  const [leaving, setLeaving] = useState(false);
  const [gone, setGone] = useState(false);
  const [skipped, setSkipped] = useState<boolean | null>(null);
  const [fixedT, setFixedT] = useState<number | null>(null);
  const flash = useRef<HTMLDivElement>(null);
  const doneRef = useRef(false);

  const finish = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    setLeaving(true);
    onDone();
    window.setTimeout(() => setGone(true), 1700);
  }, [onDone]);

  useEffect(() => {
    if (shouldSkipIntro()) { doneRef.current = true; setSkipped(true); setGone(true); onDone(); return; }
    setSkipped(false);
    // ?introT=12 freezes the scene at that second (handy for checking a moment of the animation)
    const q = new URLSearchParams(window.location.search).get("introT");
    if (q !== null && !Number.isNaN(Number(q))) setFixedT(Number(q));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onFlash = useCallback((v: number) => {
    if (flash.current) flash.current.style.opacity = String(v);
  }, []);

  if (gone) return null;

  return (
    <div className={"intro" + (leaving ? " leaving" : "")} role="region" aria-label="Intro animation">
      {skipped === false && <IntroWorld fixedT={fixedT} onFlash={onFlash} onEnd={finish} />}
      <div className="introblack" aria-hidden="true" />
      <div ref={flash} className="introflash" aria-hidden="true" />
      <div className="introbar">
        <span />
        <button className="introbtn" onClick={finish}>Skip <span aria-hidden="true">›</span></button>
      </div>
    </div>
  );
}