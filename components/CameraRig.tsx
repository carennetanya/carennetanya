"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { INTRO_SECONDS, type IntroState, type SectionKey } from "@/lib/types";

/*
 * Camera move, matched to the reference video:
 *   1. The wardrobe is tiny and far away, seen from HIGH ABOVE and from the left side.
 *   2. The camera swings round to face the wardrobe while descending (top-down -> eye level)
 *      and dollying in, so the bank grows and squares up.
 *   3. About 40% of the way through, the second door swings open (see Wardrobe.tsx).
 *   4. It settles on a framing of the open wardrobe. Nothing is skipped or cut.
 */

const V = THREE.Vector3;
const TAN = Math.tan((32 / 2) * (Math.PI / 180)); // vertical fov 32deg
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
/** Mostly ease-out (fast, then settling) with a little ease-in so the start is not a jerk. */
const swoop = (t: number) => 0.65 * easeOut(t) + 0.35 * easeInOut(t);

const START = { azimuth: -0.95, elevation: 1.2, radiusFactor: 3.4, pivot: new V(1.1, 2.2, 0) };
const END_ELEVATION = 0.08;

const itemLook: Record<SectionKey, [number, number, number]> = {
  about: [-0.4, 4.55, 0.2],
  skills: [0, 3.35, 0.1],
  work: [0, 2.1, 0.1],
  contact: [0, 0.7, 0.1],
};

function homeOf(aspect: number) {
  const portrait = aspect < 1;
  const halfWidth = portrait ? 2.3 : 4.4;
  const radius = Math.max(halfWidth / (TAN * aspect), 13.2);
  return { radius, pivot: new V(portrait ? 0.85 : 0.8, 3.0, 0) };
}

function spherical(out: THREE.Vector3, pivot: THREE.Vector3, r: number, azimuth: number, elevation: number) {
  return out.set(
    pivot.x + r * Math.sin(azimuth) * Math.cos(elevation),
    pivot.y + r * Math.sin(elevation),
    pivot.z + r * Math.cos(azimuth) * Math.cos(elevation),
  );
}

type Mode = "wait" | "intro" | "idle" | "tween" | "hold";

export default function CameraRig({
  go,
  focus,
  intro,
  onDone,
}: {
  go: boolean;
  focus: SectionKey | null;
  intro: React.MutableRefObject<IntroState>;
  onDone: () => void;
}) {
  const reduce = useRef(false);
  useEffect(() => {
    reduce.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }, []);

  const s = useRef({
    mode: "wait" as Mode,
    t0: 0,
    dur: 0.9,
    fP: new V(),
    fL: new V(),
    tP: new V(),
    tL: new V(),
    pos: new V(),
    look: new V(),
    homePos: new V(),
    pivot: new V(),
    pk: 0,
    focus: null as SectionKey | null,
  });

  useFrame(({ clock, camera, size, pointer }, delta) => {
    const c = s.current;
    if (c.mode === "wait" && !go) return; // the prologue owns the camera until it hands over
    const now = clock.elapsedTime;
    const aspect = size.width / size.height;
    const home = homeOf(aspect);
    spherical(c.homePos, home.pivot, home.radius, 0, END_ELEVATION);

    if (c.mode === "wait") {
      const r0 = home.radius * START.radiusFactor;
      spherical(c.pos, START.pivot, r0, START.azimuth, START.elevation);
      c.look.copy(START.pivot);
      if (go) {
        if (reduce.current) {
          intro.current.start = -1000; // door already open
          c.mode = "idle";
          onDone();
        } else {
          c.mode = "intro";
          c.t0 = now;
          intro.current.start = now;
        }
      }
    } else if (c.mode === "intro") {
      const k = clamp01((now - c.t0) / INTRO_SECONDS);
      const r0 = home.radius * START.radiusFactor;
      const sw = swoop(k);
      // zoom perceptually evenly: interpolate the logarithm of the distance
      const r = r0 * Math.pow(home.radius / r0, sw);
      const az = START.azimuth * (1 - sw);
      const el = START.elevation + (END_ELEVATION - START.elevation) * easeOut(clamp01(k * 1.12));
      c.look.lerpVectors(START.pivot, home.pivot, easeInOut(k));
      spherical(c.pos, c.look, r, az, el);
      if (k >= 1) {
        c.mode = "idle";
        onDone();
      }
    } else {
      if (focus !== c.focus) {
        c.focus = focus;
        c.fP.copy(c.pos);
        c.fL.copy(c.look);
        if (focus) {
          const l = new V(...itemLook[focus]);
          const halfWidth = aspect < 1 ? 1.15 : 1.5;
          const d = Math.max(halfWidth / (TAN * aspect), 2.05 / TAN);
          c.tL.copy(l);
          c.tP.set(l.x, l.y + 0.15, l.z + d);
        } else {
          c.tL.copy(home.pivot);
          c.tP.copy(c.homePos);
        }
        c.t0 = now;
        c.dur = reduce.current ? 0.01 : 0.9;
        c.mode = "tween";
      }
      if (c.mode === "tween") {
        const k = clamp01((now - c.t0) / c.dur);
        const e = easeInOut(k);
        c.pos.lerpVectors(c.fP, c.tP, e);
        c.look.lerpVectors(c.fL, c.tL, e);
        if (k >= 1) c.mode = c.focus ? "hold" : "idle";
      } else if (c.mode === "idle") {
        c.pos.copy(c.homePos);
        c.look.copy(home.pivot);
      }
    }

    c.pk += ((c.mode === "idle" ? 1 : 0) - c.pk) * Math.min(1, delta * 3);
    camera.position.set(c.pos.x + pointer.x * 0.55 * c.pk, c.pos.y + pointer.y * 0.25 * c.pk, c.pos.z);
    camera.lookAt(c.look);
  });

  return null;
}
