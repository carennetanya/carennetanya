"use client";

import { useEffect, useRef, useState } from "react";
import { SOUND_EVT, isMuted } from "@/lib/sfx";

/** December: The Christmas Song, Shawn Mendes & Camila Cabello. The rest of the year: keshi, "I Choose You". */
const SONGS = {
  xmas: { id: "aBTH6D0UL-Q", title: "The Christmas Song", by: "Camila Cabello & Shawn Mendes" },
  year: { id: "boMFsedHSBg", title: "I Choose You", by: "keshi" },
};
const srcOf = (id: string) =>
  `https://www.youtube.com/embed/${id}?autoplay=1&loop=1&playlist=${id}&playsinline=1&rel=0&modestbranding=1&enablejsapi=1`;

/**
 * The Christmas theme is permanent, so the song is too. It starts when the traffic light turns
 * green in the intro (the click that enabled sound, or Skip, is what lets the browser play it).
 * If the browser still blocks it, the first tap anywhere on the page starts it.
 */
export default function Music({ on, ready, xmas }: { on: boolean; ready: boolean; xmas: boolean }) {
  const song = xmas ? SONGS.xmas : SONGS.year;
  const frame = useRef<HTMLIFrameElement>(null);
  const [paused, setPaused] = useState(false);
  const [showNp, setShowNp] = useState(false);
  const playing = useRef(false);
  const vol = useRef(100);

  const send = (func: string, args: unknown[] = []) =>
    frame.current?.contentWindow?.postMessage(JSON.stringify({ event: "command", func, args }), "*");

  // the bottom-right equalizer mutes the song too
  useEffect(() => {
    if (!on) return;
    let fade = 0;
    const ramp = (to: number, done?: () => void) => {
      window.clearInterval(fade);
      let step = 0;
      const from = vol.current;
      fade = window.setInterval(() => {
        step++;
        vol.current = Math.round(from + ((to - from) * step) / 10);
        send("setVolume", [vol.current]);
        if (step >= 10) { window.clearInterval(fade); done?.(); }
      }, 50);
    };
    const apply = () => {
      if (isMuted()) ramp(0, () => send("mute"));
      else { send("unMute"); ramp(100); }
    };
    window.addEventListener(SOUND_EVT, apply);
    return () => { window.clearInterval(fade); window.removeEventListener(SOUND_EVT, apply); };
  }, [on]);

  // the banner shows for a few seconds once the room is on screen, then fades away
  useEffect(() => {
    if (!on || !ready) return;
    setShowNp(true);
    const t = window.setTimeout(() => setShowNp(false), 7000);
    return () => window.clearTimeout(t);
  }, [on, ready]);

  useEffect(() => {
    if (!on) return;
    // report state changes from the player so the button label is honest
    const onMsg = (e: MessageEvent) => {
      if (typeof e.data !== "string" || !e.origin.includes("youtube.com")) return;
      try {
        const d = JSON.parse(e.data);
        const st = d?.info?.playerState ?? (d?.event === "onStateChange" ? d.info : undefined);
        if (st === 1) { playing.current = true; setPaused(false); }
        else if (st === 2) setPaused(true);
      } catch { /* not ours */ }
    };
    window.addEventListener("message", onMsg);
    const listen = () => frame.current?.contentWindow?.postMessage(JSON.stringify({ event: "listening", id: 1 }), "*");
    const t = window.setInterval(() => { if (!playing.current) listen(); }, 1200);
    // blocked autoplay: the first gesture starts it
    const kick = () => { if (!playing.current) send("playVideo"); };
    window.addEventListener("pointerdown", kick, { once: true });
    window.addEventListener("keydown", kick, { once: true });
    return () => {
      window.removeEventListener("message", onMsg);
      window.removeEventListener("pointerdown", kick);
      window.removeEventListener("keydown", kick);
      window.clearInterval(t);
    };
  }, [on]);

  if (!on) return null;
  return (
    <>
      {/* the video itself stays out of sight: only the sound is wanted */}
      <iframe
        ref={frame}
        className="songframe"
        title={`${song.title}, ${song.by}`}
        src={srcOf(song.id)}
        allow="autoplay; encrypted-media"
        referrerPolicy="strict-origin-when-cross-origin"
        tabIndex={-1}
        aria-hidden="true"
        onLoad={() => { frame.current?.contentWindow?.postMessage(JSON.stringify({ event: "listening", id: 1 }), "*"); if (isMuted()) send("mute"); }}
      />
      {showNp && <div className={"nowplaying" + (xmas ? "" : " plain")} role="status">
        {xmas && <span className="np-lights" aria-hidden="true" />}
        <div className="np-top">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M4 15v-3a8 8 0 0116 0v3" /><rect x="3" y="14" width="4" height="6" rx="1.5" fill="currentColor" /><rect x="17" y="14" width="4" height="6" rx="1.5" fill="currentColor" />
          </svg>
          <b>NOW PLAYING...</b>
        </div>
        <div className="np-song">{song.title} <i>({song.by})</i></div>
      </div>}
    </>
  );
}