"use client";

import { useEffect, useRef } from "react";

/**
 * The very first screen: a dark room with two glowing eyes and a sad mouth. The eyes follow the
 * cursor and blink; hovering shows a line of text. One tap turns the mouth into a smile (and, because
 * it is a tap, lets the browser play sound), then the parent fades this screen into the night sky.
 */
export default function Face({ happy, onTap }: { happy: boolean; onTap: () => void }) {
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const move = (e: PointerEvent) => {
      const el = box.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
      const a = Math.atan2(dy, dx), d = Math.min(Math.hypot(dx, dy) / 150, 1);
      el.style.setProperty("--ex", `${(Math.cos(a) * 5 * d).toFixed(2)}px`);
      el.style.setProperty("--ey", `${(Math.sin(a) * 5 * d).toFixed(2)}px`);
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, []);

  return (
    <div className={"faceStage" + (happy ? " happy" : "")}>
      <div
        ref={box}
        className={"facebox" + (happy ? " happy" : "")}
        role="button"
        tabIndex={0}
        aria-label="Tap to come in. Turn your volume on first."
        onClick={onTap}
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onTap(); } }}
      >
        <div className="fc-hover">{happy ? "yay! welcome to my world ♡" : "hey you! tap me, come see what I made :)"}</div>
        <div className="fc-eye l"><i /></div>
        <div className="fc-eye r"><i /></div>
        <svg className="fc-mouth" viewBox="0 0 200 40" aria-hidden="true" focusable="false">
          <path d="M 0 30 Q 100 0 200 30" />
        </svg>
      </div>
      <div className="fc-vol">psst… don&rsquo;t forget to turn your volume on ♪</div>
    </div>
  );
}
