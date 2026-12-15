"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { Mosaic, Welcome } from "./Loader";
import Panels, { type WorkSub } from "./Panels";
import { SECTIONS, type SectionKey } from "@/lib/types";

const LockerScene = dynamic(() => import("./LockerScene"), { ssr: false });

type Phase = "welcome" | "solid" | "mosaic" | "done";
const isKey = (h: string): h is SectionKey => (SECTIONS as string[]).includes(h);

export default function Portfolio() {
  const [phase, setPhase] = useState<Phase>("welcome");
  const [go, setGo] = useState(false); // starts the camera move
  const [introDone, setIntroDone] = useState(false);
  const [focus, setFocus] = useState<SectionKey | null>(null); // where the camera is
  const [shown, setShown] = useState<SectionKey | null>(null); // which panel is up
  const [sub, setSub] = useState<WorkSub>("folders");
  const shownRef = useRef<SectionKey | null>(null);
  const timer = useRef(0);

  const onFull = useCallback(() => {
    setPhase("solid");
    setTimeout(() => { setPhase("mosaic"); setGo(true); }, 220);
  }, []);
  const onMosaicDone = useCallback(() => setPhase("done"), []);

  const open = useCallback((k: SectionKey, push = true) => {
    window.clearTimeout(timer.current);
    setFocus(k);
    // let the camera fly in first, then bring the panel up
    timer.current = window.setTimeout(() => {
      shownRef.current = k;
      setShown(k);
      setSub("folders");
    }, shownRef.current ? 0 : 650);
    if (push && window.location.hash !== "#" + k) window.location.hash = k;
  }, []);

  const close = useCallback((push = true) => {
    window.clearTimeout(timer.current);
    shownRef.current = null;
    setShown(null);
    setFocus(null);
    if (push && window.location.hash) history.pushState("", document.title, window.location.pathname + window.location.search);
  }, []);

  const onClose = useCallback(() => {
    if (shownRef.current === "work" && sub !== "folders") setSub("folders");
    else close();
  }, [close, sub]);

  // hash routing: #about, #skills, #work, #contact
  const introDoneRef = useRef(false);
  useEffect(() => { introDoneRef.current = introDone; }, [introDone]);
  const route = useCallback(() => {
    if (!introDoneRef.current) return;
    const h = window.location.hash.slice(1);
    if (isKey(h)) open(h, false);
    else close(false);
  }, [open, close]);
  useEffect(() => {
    window.addEventListener("hashchange", route);
    return () => window.removeEventListener("hashchange", route);
  }, [route]);
  useEffect(() => { if (introDone) route(); }, [introDone, route]);

  useEffect(() => {
    document.body.classList.toggle("modal", shown !== null);
  }, [shown]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <>
      <nav aria-label="Sections" className={go ? "" : "hide"}>
        {SECTIONS.map((k) => (
          <button key={k} onClick={() => introDone && open(k)}>
            {k === "work" ? "Selected work" : k}
          </button>
        ))}
      </nav>

      <LockerScene go={go} focus={focus} onPick={open} onIntroDone={() => setIntroDone(true)} />

      <button className="close" aria-label="Close panel" onClick={onClose}>&times;</button>
      <Panels shown={shown} sub={sub} setSub={setSub} />

      {(phase === "welcome" || phase === "solid") && <Welcome solid={phase === "solid"} onFull={onFull} />}
      {phase === "mosaic" && <Mosaic onDone={onMosaicDone} />}
    </>
  );
}
