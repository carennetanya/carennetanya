"use client";

import { useEffect, useMemo, useRef, useState } from "react";

/** "WELCOME" with a percentage counter. Calls onFull once it reaches 100. */
export function Welcome({ solid, onFull }: { solid: boolean; onFull: () => void }) {
  const [n, setN] = useState(0);
  const fired = useRef(false);
  useEffect(() => {
    const t = setInterval(() => {
      setN((v) => Math.min(100, v + 3 + Math.random() * 7));
    }, 60);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    if (n >= 100 && !fired.current) {
      fired.current = true;
      const t = setTimeout(onFull, 250);
      return () => clearTimeout(t);
    }
  }, [n, onFull]);
  return (
    <div id="loader" className={solid ? "solid" : ""} aria-hidden="true">
      <div className="lnote">Template &middot; sample content, replace with your own</div>
      <h1>WELCOME</h1>
      <div className="count"><span>{Math.floor(n)}</span><small>%</small></div>
    </div>
  );
}

/**
 * The teal screen breaks up into square blocks that vanish in random order,
 * revealing the scene (and the start of the camera move) underneath.
 */
export function Mosaic({ onDone, duration = 900 }: { onDone: () => void; duration?: number }) {
  const { cols, rows } = useMemo(() => {
    const cell = Math.max(56, Math.round(window.innerWidth / 12));
    return { cols: Math.ceil(window.innerWidth / cell), rows: Math.ceil(window.innerHeight / cell) };
  }, []);
  const delays = useMemo(() => Array.from({ length: cols * rows }, () => Math.random() * duration * 0.8), [cols, rows, duration]);
  const [off, setOff] = useState<boolean[]>(() => delays.map(() => false));

  useEffect(() => {
    const timers = delays.map((d, i) =>
      setTimeout(() => setOff((o) => { const c = o.slice(); c[i] = true; return c; }), d + 30),
    );
    const end = setTimeout(onDone, duration + 200);
    return () => { timers.forEach(clearTimeout); clearTimeout(end); };
  }, [delays, duration, onDone]);

  return (
    <div id="mosaic" aria-hidden="true" style={{ gridTemplateColumns: `repeat(${cols},1fr)`, gridTemplateRows: `repeat(${rows},1fr)` }}>
      {off.map((o, i) => <i key={i} className={o ? "off" : ""} />)}
    </div>
  );
}
