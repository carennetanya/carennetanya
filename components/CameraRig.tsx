"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import type { Handoff, IntroState, SectionKey } from "@/lib/types";

/*
 * Camera move after the intro: the camera starts high in a front corner of the bedroom, looking down
 * diagonally at the wardrobe. It glides down to the home framing, turning smoothly to face it,
 * and about a second in the second door swings open (see Wardrobe.tsx).
 */

const V = THREE.Vector3;
const TAN = Math.tan((32 / 2) * (Math.PI / 180)); // vertical fov 32deg
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const GLIDE = 4.4;
const END_ELEVATION = 0.08;
/** Where the camera starts once the intro is over: high and off to one side, a diagonal look down at the wardrobe. */
export const START_POS: [number, number, number] = [15, 12.6, 15];
export const START_LOOK: [number, number, number] = [0.8, 3.0, 0];
const _q = new THREE.Quaternion();
/** The laptop screen, and the direction its glass faces (tilted back a little). */
const SCREEN_LOOK: [number, number, number] = [8.9, 2.98, -0.31];
const SCREEN_NORMAL = new THREE.Vector3(0, 0.2, 0.98).normalize();

const itemLook: Record<SectionKey, [number, number, number]> = {
  about: [1.86, 4.29, 1.65], // the ID card on the open mirror door
  skills: [9.2, 3.3, -0.3], // the jewelry box and the laptop on the desk
  work: [9.2, 3.3, -0.3], // the storage box once it has landed on the desk by the laptop
  contact: [0, 0.6, 0.1],
};
/** The door card faces away from the door at about 45 degrees; the rest face straight out. */
/** Extra camera height so the lifted lids show what is inside. */
const itemLift: Partial<Record<SectionKey, number>> = { skills: 1.7, work: 1.7 };
const itemDir: Partial<Record<SectionKey, [number, number, number]>> = { about: [-0.712, 0, 0.703] };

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

type Mode = "wait" | "glide" | "idle" | "tween" | "hold";

export default function CameraRig({
  go,
  focus,
  screenView = false,
  intro,
  handoff,
  onDone,
}: {
  go: boolean;
  focus: SectionKey | null;
  screenView?: boolean;
  intro: React.MutableRefObject<IntroState>;
  handoff: React.MutableRefObject<Handoff>;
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
    gP: new V(),
    gD: new V(),
    gQ: new THREE.Quaternion(),
    pivot: new V(),
    pk: 0,
    focus: null as SectionKey | null,
    sv: false,
  });

  useFrame(({ clock, camera, size, pointer }, delta) => {
    const c = s.current;
    if (c.mode === "wait" && !go) {
      // the intro is on screen: wait high up in a front corner of the room, looking down at the wardrobe
      camera.position.set(START_POS[0], START_POS[1], START_POS[2]);
      camera.lookAt(START_LOOK[0], START_LOOK[1], START_LOOK[2]);
      return;
    }
    const now = clock.elapsedTime;
    const aspect = size.width / size.height;
    const home = homeOf(aspect);
    spherical(c.homePos, home.pivot, home.radius, 0, END_ELEVATION);

    if (c.mode === "wait") {
      if (go) {
        const h = handoff.current;
        if (h.skip || reduce.current || !h.look) {
          intro.current.start = -1000; // door already open
          c.mode = "idle";
          onDone();
        } else {
          // start from wherever the prologue left the camera, looking where it was looking
          c.gP.copy(camera.position);
          c.gD.set(h.look[0], h.look[1], h.look[2]).sub(c.gP).normalize();
          const d1 = new V().subVectors(home.pivot, c.homePos).normalize();
          c.gQ.setFromUnitVectors(c.gD, d1);
          c.pos.copy(c.gP);
          c.look.copy(c.gP).addScaledVector(c.gD, 10);
          c.mode = "glide";
          c.t0 = now;
          intro.current.start = now;
        }
      }
    } else if (c.mode === "glide") {
      const k = clamp01((now - c.t0) / GLIDE);
      const e = easeInOut(k);
      c.pos.lerpVectors(c.gP, c.homePos, e);
      _q.identity().slerp(c.gQ, e);
      c.look.copy(c.gD).applyQuaternion(_q).multiplyScalar(10).add(c.pos);
      if (k >= 1) {
        c.mode = "idle";
        onDone();
      }
    } else {
      if (focus !== c.focus || screenView !== c.sv) {
        const prev = c.focus;
        const svPrev = c.sv;
        c.focus = focus;
        c.sv = screenView;
        c.fP.copy(c.pos);
        c.fL.copy(c.look);
        if (focus === "skills" && screenView) {
          const dd = Math.max(0.58 / (TAN * aspect), 0.37 / TAN);
          c.tL.set(...SCREEN_LOOK);
          c.tP.copy(c.tL).addScaledVector(SCREEN_NORMAL, dd);
        } else if (focus) {
          const l = new V(...itemLook[focus]);
          const card = focus === "about";
          const wide = focus === "work" || focus === "skills";
          const halfWidth = card ? 0.62 : aspect < 1 ? (focus === "work" ? 1.2 : focus === "skills" ? 1.35 : 1.15) : 1.5;
          const d = Math.max(halfWidth / (TAN * aspect), (card ? 0.6 : focus === "work" || focus === "skills" ? 1.65 : 2.05) / TAN);
          const n = itemDir[focus] ?? [0, 0, 1];
          if (aspect < 1 && wide) l.x = focus === "work" ? 10.1 : 9.85; // phones: centre on the box so the whole fan fits
          c.tL.copy(l);
          c.tP.set(l.x + n[0] * d, l.y + (card ? 0 : itemLift[focus] ?? 0.15), l.z + n[2] * d);
        } else {
          c.tL.copy(home.pivot);
          c.tP.copy(c.homePos);
        }
        c.t0 = now;
        c.dur = reduce.current ? 0.01 : (focus === "skills" && screenView) ? 1.4 : (focus === "skills" && svPrev && !screenView) ? 1.1 : (focus === "work" || focus === "skills") && prev !== focus ? 2.1 : (prev === "work" || prev === "skills") ? 1.7 : 0.9;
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
