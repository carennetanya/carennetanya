"use client";

import { useEffect, useRef, useState } from "react";
import { SOUND_EVT, isMuted } from "@/lib/sfx";

import { TRACKS, player, usePlayer } from "@/lib/playlist";

const srcOf = (id: string) =>
  `https://www.youtube.com/embed/${id}?autoplay=1&loop=1&playlist=${id}&playsinline=1&rel=0&modestbranding=1&enablejsapi=1`;

/**
 * The Christmas theme is permanent, so the song is too. It starts when the traffic light turns
 * green in the intro (the click that enabled sound, or Skip, is what lets the browser play it).
 * If the browser still blocks it, the first tap anywhere on the page starts it.
 */
export default function Music({ on, ready, xmas }: { on: boolean; ready: boolean; xmas: boolean }) {
  const { idx, paused, open } = usePlayer();
  const song = TRACKS[idx];
  const frame = useRef<HTMLIFrameElement>(null);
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
    const t = window.setTimeout(() => setShowNp(false), 6000);
    return () => window.clearTimeout(t);
  }, [on, ready, idx]);

  // a new song starts fresh; pausing / resuming comes from the player bar
  useEffect(() => { playing.current = false; }, [idx]);
  useEffect(() => { if (on && playing.current) send(paused ? "pauseVideo" : "playVideo"); }, [paused, on]);

  useEffect(() => {
    if (!on) return;
    // report state changes from the player so the button label is honest
    const onMsg = (e: MessageEvent) => {
      if (typeof e.data !== "string" || !e.origin.includes("youtube.com")) return;
      try {
        const d = JSON.parse(e.data);
        const st = d?.info?.playerState ?? (d?.event === "onStateChange" ? d.info : undefined);
        if (st === 1) { playing.current = true; player.set({ paused: false }); }
        else if (st === 2) player.set({ paused: true });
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
  void open;
  return (
    <>
      {/* the video itself stays out of sight: only the sound is wanted */}
      <iframe
        key={song.id}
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

/** Shown while the music box is open: "Caren's playlist" at the top, the song and its controls at the bottom. */
export function PlayerBar({ show }: { show: boolean }) {
  const { open, idx, paused } = usePlayer();
  const t = TRACKS[idx];
  if (!open || !show) return null;
  const ic = { width: 22, height: 22, viewBox: "0 0 24 24", fill: "currentColor", "aria-hidden": true } as const;
  return (
    <>
      <div className="pl-top" role="status"><span aria-hidden="true">&#9835;</span> Caren&apos;s playlist <span aria-hidden="true">&#9835;</span></div>
      <div className="pl-bar" role="group" aria-label="Music player">
        <div className="pl-title" key={t.id}><b>{t.title}</b><i>{t.by}</i></div>
        <div className="pl-btns">
          <button type="button" onClick={() => player.prev()} aria-label="Previous song"><svg {...ic}><path d="M6 5h2v14H6zM20 5v14L9.5 12z" /></svg></button>
          <button type="button" className="main" onClick={() => player.togglePause()} aria-label={paused ? "Play" : "Pause"}>
            {paused ? <svg {...ic}><path d="M8 5v14l11-7z" /></svg> : <svg {...ic}><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" /></svg>}
          </button>
          <button type="button" onClick={() => player.next()} aria-label="Next song"><svg {...ic}><path d="M16 5h2v14h-2zM4 5v14l10.5-7z" /></svg></button>
        </div>
      </div>
    </>
  );
}