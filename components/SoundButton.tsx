"use client";

import { useEffect, useState } from "react";
import { SOUND_EVT, isMuted, setMuted, soundRunning, unlockSound } from "@/lib/sfx";

/**
 * Bottom-right equalizer: three bars that dance while sound is playing and go flat when muted.
 * Sound is attempted as soon as the page loads; browsers usually refuse until the visitor does
 * something, so the first tap, click or key press anywhere starts it (no prompt needed).
 */
export default function SoundButton() {
  const [state, setState] = useState<"wait" | "on" | "muted">("wait");

  useEffect(() => {
    const sync = () => setState(!soundRunning() ? "wait" : isMuted() ? "muted" : "on");
    window.addEventListener(SOUND_EVT, sync);
    unlockSound(); // works at once if the browser already trusts this site
    const kick = () => unlockSound();
    const evs = ["pointerdown", "keydown", "touchend", "click"] as const;
    evs.forEach((e) => window.addEventListener(e, kick, { passive: true }));
    sync();
    return () => { window.removeEventListener(SOUND_EVT, sync); evs.forEach((e) => window.removeEventListener(e, kick)); };
  }, []);

  const toggle = () => {
    if (state === "wait") { unlockSound(); return; }
    setMuted(state === "on");
  };

  return (
    <button className={"eq " + state} onClick={toggle}
      aria-label={state === "on" ? "Mute sound" : state === "muted" ? "Unmute sound" : "Turn sound on"}
      title={state === "on" ? "Mute" : state === "muted" ? "Unmute" : "Sound"}>
      <span className="eqb" aria-hidden="true">
        {[0, 1, 2, 3].map((b) => (
          <i key={b} style={{ ["--b" as string]: b }}>
            <b />
          </i>
        ))}
      </span>
    </button>
  );
}
