"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import Intro from "./Intro";
import Modes from "./Modes";
import Music, { PlayerBar } from "./Music";
import { player } from "@/lib/playlist";
import SoundButton from "./SoundButton";
import { clockIn, zoneOf, type ClockWho } from "@/lib/clock";
import Panels, { type WorkSub } from "./Panels";
import { SECTIONS, daylightAt, type SectionKey } from "@/lib/types";

const LockerScene = dynamic(() => import("./LockerScene"), { ssr: false });

const isKey = (h: string): h is SectionKey => (SECTIONS as string[]).includes(h);

export default function Portfolio() {
  const [go, setGo] = useState(false); // starts the camera move
  const [introDone, setIntroDone] = useState(false);
  const [focus, setFocus] = useState<SectionKey | null>(null); // where the camera is
  const [shown, setShown] = useState<SectionKey | null>(null); // which panel is up
  const [sub, setSub] = useState<WorkSub>("folders");
  const [screenOn, setScreenOn] = useState(false); // the camera is looking at the laptop screen (Skills)
  const shownRef = useRef<SectionKey | null>(null);
  const timer = useRef(0);

  const onIntroEnd = useCallback(() => setGo(true), []);

  // Real time mode: sky and room follow the visitor's clock. Off = always night.
  const [realTime, setRealTime] = useState(false);
  // Christmas decorations only from 1 to 31 December (the visitor's own date)
  const [xmas] = useState(() => new Date().getMonth() === 11);
  // before the music box is opened: the Christmas Song in December, keshi the rest of the year
  useEffect(() => { if (!player.get().open) player.set({ idx: xmas ? 1 : 0 }); }, [xmas]);
  const [song, setSong] = useState(false);
  const startSong = useCallback(() => setSong(true), []);
  const [who, setWho] = useState<ClockWho>("you");
  const [hour, setHour] = useState(22);
  useEffect(() => {
    const tick = () => { const c = clockIn(zoneOf(who)); setHour(c.h + c.m / 60); };
    tick();
    const id = window.setInterval(tick, 30000);
    return () => window.clearInterval(id);
  }, [who]);
  const sun = realTime ? daylightAt(hour) : 0;

  const open = useCallback((k: SectionKey, push = true) => {
    window.clearTimeout(timer.current);
    setFocus(k);
    // let the camera fly in first, then bring the panel up
    setSub("folders");
    setScreenOn(false);
    if (k === "work" || k === "skills") {
      // the folders are 3D objects that rise out of the storage box; the panel only comes up for a page of work
      shownRef.current = null;
      setShown(null);
    } else {
      timer.current = window.setTimeout(() => {
        shownRef.current = k;
        setShown(k);
      }, shownRef.current ? 0 : 650);
    }
    if (push && window.location.hash !== "#" + k) window.location.hash = k;
  }, []);

  const close = useCallback((push = true) => {
    window.clearTimeout(timer.current);
    shownRef.current = null;
    setShown(null);
    setScreenOn(false);
    setFocus(null);
    if (push && window.location.hash) history.pushState("", document.title, window.location.pathname + window.location.search);
  }, []);

  // a folder was clicked in the 3D scene, or "back to folders" was pressed in a work page
  const pickTimer = useRef(0);
  const setWorkSub = useCallback((s: WorkSub) => {
    window.clearTimeout(pickTimer.current);
    setSub(s);
    if (s === "folders") { shownRef.current = null; setShown(null); }
    else {
      // let the chosen folder lift out of the box first, then fade the page in over it
      pickTimer.current = window.setTimeout(() => { shownRef.current = "work"; setShown("work"); }, 420);
    }
  }, []);
  const onClose = useCallback(() => {
    if (shownRef.current === "work") setWorkSub("folders");
    else if (screenOn) setScreenOn(false);
    else close();
  }, [close, setWorkSub, screenOn]);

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
    document.body.classList.toggle("screenview", screenOn);
    document.body.classList.toggle("work3d", (focus === "work" || focus === "skills") && shown === null);
  }, [shown, focus, screenOn]);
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

      <LockerScene go={go} focus={focus} onPick={open} onIntroDone={() => setIntroDone(true)} sun={sun} xmas={xmas} workLive={focus === "work" && shown === null && sub === "folders"} onFolder={setWorkSub} chosenFolder={focus === "work" && sub !== "folders" ? (sub as "wins" | "projects" | "campus" | "certs") : null} screenView={screenOn} onPlugged={() => setScreenOn(true)} onScreen={() => setScreenOn(true)} />

      <Intro onDone={onIntroEnd} onSong={startSong} />

      <Modes show={go} realTime={realTime} setRealTime={setRealTime} who={who} setWho={setWho} sun={sun} />
      <Music on={song} ready={go} xmas={xmas} />
      <PlayerBar show={go && focus === null} />
      <SoundButton />

      <button className="close" aria-label="Close panel" onClick={onClose}>&times;</button>
      <Panels shown={shown} sub={sub} setSub={setWorkSub} />

    </>
  );
}