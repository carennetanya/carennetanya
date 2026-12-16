"use client";

import { useEffect, useRef, useState } from "react";
import { clockIn, zoneOf, type Clock, type ClockWho } from "@/lib/clock";

/** The Christmas Song, Shawn Mendes & Camila Cabello (official ShawnMendesVEVO upload). */
export const SONG_ID = "aBTH6D0UL-Q";
const SONG_SRC =
  `https://www.youtube.com/embed/${SONG_ID}?autoplay=1&loop=1&playlist=${SONG_ID}&playsinline=1&rel=0&modestbranding=1&enablejsapi=1`;

const pad = (n: number) => String(n).padStart(2, "0");

/** Light snow drifting over the whole page while Christmas mode is on. */
function Snow({ on }: { on: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const onRef = useRef(on);
  onRef.current = on;
  useEffect(() => {
    const cv = ref.current!;
    const g = cv.getContext("2d")!;
    let w = 0, h = 0, raf = 0, alpha = 0, last = performance.now();
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth; h = window.innerHeight;
      cv.width = w * dpr; cv.height = h * dpr;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);
    const flakes = Array.from({ length: 140 }, () => ({
      x: Math.random() * window.innerWidth, y: Math.random() * window.innerHeight,
      r: 0.8 + Math.random() * 2.6, v: 18 + Math.random() * 48, s: Math.random() * 6.28, a: 0.35 + Math.random() * 0.55,
    }));
    const tick = (t: number) => {
      const dt = Math.min(0.05, (t - last) / 1000); last = t;
      alpha += ((onRef.current ? 1 : 0) - alpha) * Math.min(1, dt * 2.5);
      g.clearRect(0, 0, w, h);
      if (alpha > 0.01) {
        for (const f of flakes) {
          f.y += f.v * dt; f.s += dt * 0.8; f.x += Math.sin(f.s) * 14 * dt;
          if (f.y > h + 6) { f.y = -6; f.x = Math.random() * w; }
          g.globalAlpha = f.a * alpha;
          g.fillStyle = "#fff";
          g.shadowColor = "rgba(160,190,255,.8)"; g.shadowBlur = 4;
          g.beginPath(); g.arc(f.x, f.y, f.r, 0, 6.2832); g.fill();
        }
        g.globalAlpha = 1;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", resize); };
  }, []);
  return <canvas ref={ref} className="snow" aria-hidden />;
}

/** A working clock: the hands show the real local time and the second hand sweeps while the mode is on. */
function ClockIcon({ now, on }: { now: Clock; on: boolean }) {
  const sec = now.s, min = now.m + sec / 60, hr = (now.h % 12) + min / 60;
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden>
      <circle cx="12" cy="12" r="9.6" />
      <path d="M12 3.6v1.3M20.4 12h-1.3M12 20.4v-1.3M3.6 12h1.3" strokeWidth="1.4" />
      <line x1="12" y1="12" x2="12" y2="7.4" transform={`rotate(${hr * 30} 12 12)`} />
      <line x1="12" y1="12" x2="12" y2="5.2" transform={`rotate(${min * 6} 12 12)`} strokeWidth="1.4" />
      {on && <line className="sechand" x1="12" y1="13.4" x2="12" y2="4.6" transform={`rotate(${sec * 6} 12 12)`} strokeWidth="1" />}
      <circle cx="12" cy="12" r="1.1" fill="currentColor" stroke="none" />
    </svg>
  );
}

/** A little Christmas tree whose lights twinkle while the mode is on. */
function TreeIcon({ on }: { on: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" aria-hidden>
      <path d="M12 3.2l1.1 2.2 2.4.3-1.8 1.6.5 2.4L12 8.5l-2.2 1.2.5-2.4-1.8-1.6 2.4-.3z" fill="currentColor" strokeWidth="0.6" />
      <path d="M12 8.6l-4 5.2h2.4L6.6 18h10.8l-3.8-4.2H16z" />
      <path d="M12 18v3" />
      <circle className={on ? "tw t1" : "tw"} cx="10.2" cy="14.8" r="0.9" fill="currentColor" stroke="none" />
      <circle className={on ? "tw t2" : "tw"} cx="13.8" cy="12.4" r="0.9" fill="currentColor" stroke="none" />
      <circle className={on ? "tw t3" : "tw"} cx="14" cy="16.3" r="0.9" fill="currentColor" stroke="none" />
    </svg>
  );
}

export default function Modes({ show, realTime, setRealTime, who, setWho, xmas, setXmas, sun }: {
  show: boolean; realTime: boolean; setRealTime: (v: boolean) => void; who: ClockWho; setWho: (w: ClockWho) => void;
  xmas: boolean; setXmas: (v: boolean) => void; sun: number;
}) {
  const [now, setNow] = useState<Clock | null>(null);
  const [paused, setPaused] = useState(false);
  const frame = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    const tick = () => setNow(clockIn(zoneOf(realTime ? who : "you")));
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [realTime, who]);
  const clock = now?.label ?? "";

  const send = (func: string) =>
    frame.current?.contentWindow?.postMessage(JSON.stringify({ event: "command", func, args: [] }), "*");
  const togglePlay = () => { send(paused ? "playVideo" : "pauseVideo"); setPaused(!paused); };

  const phase = sun > 0.85 ? "day" : sun < 0.15 ? "night" : "dusk";

  return (
    <>
      <div className={"modes" + (show ? "" : " hide")}>
        <div className={"mode clock" + (realTime ? " on" : "")} role="group" aria-label="Real time mode">
          <button className="ck" aria-pressed={realTime}
            title={realTime ? `Real time on${who === "caren" ? " · Caren's time in Surabaya" : " · your local time"}${clock ? ` · ${clock}` : ""} (${phase}). Tap to turn off` : `Real time · your local time is ${clock}. Tap to match the sky and lights to it`}
            onClick={() => setRealTime(!realTime)}>
            <ClockIcon now={now ?? { h: 0, m: 0, s: 0, label: "" }} on={realTime} />
            <span className="tm">{clock || "--:--"}</span>
          </button>
          {realTime && (
            <span className="who" role="radiogroup" aria-label="Whose time">
              <button role="radio" aria-checked={who === "you"} className={who === "you" ? "sel" : ""} onClick={() => setWho("you")} title="Your own local time">You</button>
              <button role="radio" aria-checked={who === "caren"} className={who === "caren" ? "sel" : ""} onClick={() => setWho("caren")} title="Caren's time in Surabaya, Indonesia">Caren</button>
            </span>
          )}
        </div>
        {/* the click that turns this on is also what lets the browser start the music */}
        <button className={"mode xmas" + (xmas ? " on" : "")} aria-pressed={xmas}
          aria-label="Christmas mode" title="Christmas mode - decorations, snow and The Christmas Song"
          onClick={() => { setPaused(false); setXmas(!xmas); }}>
          <TreeIcon on={xmas} />
        </button>
      </div>

      <Snow on={xmas} />

      {xmas && (
        <div className="player">
          <iframe
            ref={frame}
            title="The Christmas Song, Shawn Mendes and Camila Cabello"
            src={SONG_SRC}
            allow="autoplay; encrypted-media"
            referrerPolicy="strict-origin-when-cross-origin"
          />
          <div className="pbar">
            <span>♪ The Christmas Song · Camila Cabello &amp; Shawn Mendes</span>
            <button onClick={togglePlay} aria-label={paused ? "Play" : "Pause"}>{paused ? "▶" : "❚❚"}</button>
          </div>
        </div>
      )}
    </>
  );
}
