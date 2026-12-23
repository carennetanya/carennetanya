"use client";

import { useEffect, useRef, useState } from "react";

/** The Christmas Song, Shawn Mendes & Camila Cabello (official ShawnMendesVEVO upload). */
export const SONG_ID = "aBTH6D0UL-Q";
const SONG_SRC =
  `https://www.youtube.com/embed/${SONG_ID}?autoplay=1&loop=1&playlist=${SONG_ID}&playsinline=1&rel=0&modestbranding=1&enablejsapi=1`;

/**
 * The Christmas theme is permanent, so the song is too. It starts when the traffic light turns
 * green in the intro (the click that enabled sound, or Skip, is what lets the browser play it).
 * If the browser still blocks it, the first tap anywhere on the page starts it.
 */
export default function Music({ on }: { on: boolean }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [paused, setPaused] = useState(false);
  const playing = useRef(false);

  const send = (func: string) =>
    frame.current?.contentWindow?.postMessage(JSON.stringify({ event: "command", func, args: [] }), "*");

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
    <div className="player">
      <iframe
        ref={frame}
        title="The Christmas Song, Shawn Mendes and Camila Cabello"
        src={SONG_SRC}
        allow="autoplay; encrypted-media"
        referrerPolicy="strict-origin-when-cross-origin"
        onLoad={() => frame.current?.contentWindow?.postMessage(JSON.stringify({ event: "listening", id: 1 }), "*")}
      />
      <div className="pbar">
        <span>♪ The Christmas Song · Camila Cabello &amp; Shawn Mendes</span>
        <button onClick={() => { send(paused ? "playVideo" : "pauseVideo"); setPaused(!paused); }} aria-label={paused ? "Play" : "Pause"}>{paused ? "▶" : "❚❚"}</button>
      </div>
    </div>
  );
}
