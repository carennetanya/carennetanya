"use client";

import { useEffect, useRef, useState } from "react";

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

export default function Modes({ show, realTime, setRealTime, xmas, setXmas, sun }: {
  show: boolean; realTime: boolean; setRealTime: (v: boolean) => void;
  xmas: boolean; setXmas: (v: boolean) => void; sun: number;
}) {
  const [clock, setClock] = useState("");
  const [paused, setPaused] = useState(false);
  const frame = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    const tick = () => { const d = new Date(); setClock(`${pad(d.getHours())}:${pad(d.getMinutes())}`); };
    tick();
    const id = window.setInterval(tick, 15000);
    return () => window.clearInterval(id);
  }, []);

  const send = (func: string) =>
    frame.current?.contentWindow?.postMessage(JSON.stringify({ event: "command", func, args: [] }), "*");
  const togglePlay = () => { send(paused ? "playVideo" : "pauseVideo"); setPaused(!paused); };

  const phase = sun > 0.85 ? "day" : sun < 0.15 ? "night" : "dusk";

  return (
    <>
      <div className={"modes" + (show ? "" : " hide")}>
        <button className={"mode" + (realTime ? " on" : "")} aria-pressed={realTime} onClick={() => setRealTime(!realTime)}
          title="Match the sky and the room's lights to your local time">
          <i className="dot" />Real time
          <span className="sub">{clock}{realTime ? ` · ${phase}` : ""}</span>
        </button>
        {/* the click that turns this on is also what lets the browser start the music */}
        <button className={"mode xmas" + (xmas ? " on" : "")} aria-pressed={xmas}
          onClick={() => { setPaused(false); setXmas(!xmas); }}>
          <i className="dot" />Christmas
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