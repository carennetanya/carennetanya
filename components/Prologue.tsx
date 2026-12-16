"use client";

import { useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { Html } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import type { EnvRef } from "@/lib/types";

/*
 * Opening sequence, all in 3D, in a room that starts completely dark.
 *
 *   0.0s  black
 *   0.6s  a light enters from the left and drags a trail of glowing particles to the centre
 *   ~3.4s the trail condenses, head first, into the word "Caren" (particles, then a crisp glow)
 *   ~5.2s the camera glides straight through the text toward the bedroom window,
 *         which slowly glows; the lamps and fairy lights come on as it arrives
 *   ~8.4s an "Open here" button waits in front of the window
 *   click the window swings open, light pours in, the room floods, and hand-over to the
 *         wardrobe camera move (CameraRig)
 */

export const WINDOW = new THREE.Vector3(9.6, 6.0, -0.88);
const TAN = Math.tan((32 / 2) * (Math.PI / 180));
const N = 6500; // particles

const LEAD = 0.6;     // black before the light appears
const TRAVEL = 1.9;   // head crosses from the screen edge to the centre
const TRAIL = 0.9;    // length of the trail, in seconds of travel
const MORPH = 1.0;    // time each particle takes to settle into the text
const HOLD = 0.8;     // text rests before the camera moves
const ZOOM = 3.2;     // dolly to the window
const T_FORM = LEAD + TRAVEL + TRAIL + MORPH;
const T_ZOOM = T_FORM + HOLD;
const T_READY = T_ZOOM + ZOOM;

const FLASH_AT = 0.9; // seconds after the click when the white-out begins
const DONE_AT = 1.9;  // seconds after the click when control passes to the wardrobe camera

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const ss = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

const VERT = /* glsl */ `
attribute vec3 aTarget; attribute float aIdx; attribute vec4 aRand;
uniform float uTime, uStartX, uL, uTrail, uSpeed, uMorphT, uTextW, uDisperse, uScale, uSize, uAlpha, uHalo;
uniform vec3 uCenter;
varying float vA; varying float vHot;

vec3 pathAt(float u) {
  float k = 1.0 - u;
  float amp = uTextW * 0.22;
  return vec3(mix(uStartX, uCenter.x, u),
              uCenter.y + amp * k * sin(u * 5.2 + 0.4),
              uCenter.z + amp * 0.9 * k * sin(u * 3.1 + 1.2));
}

void main() {
  float s = uSpeed * uTime - aIdx * uTrail;   // distance travelled by this particle
  float u = s / uL;
  vec3 p; float a = 1.0; float sz = 1.0; float hot = 0.0;
  if (s < 0.0) {
    p = pathAt(0.0); a = 0.0;
  } else if (u <= 1.0) {
    // riding the trail: the first few particles are the bright head
    p = pathAt(u) + (aRand.xyz - 0.5) * uTextW * 0.012 * (0.4 + aIdx * 2.0);
    float head = 1.0 - smoothstep(0.0, 0.012, aIdx);
    a = 1.0 - aIdx * 0.9;
    sz = mix(1.0, 0.4, aIdx) + head * 5.0;
    hot = head + (1.0 - aIdx) * 0.5;
  } else {
    // arrived: flow from the end of the path to this particle's place in the lettering
    float m = clamp((s - uL) / (uSpeed * uMorphT), 0.0, 1.0);
    float e = m * m * (3.0 - 2.0 * m);
    vec3 from = pathAt(1.0) + (aRand.xyz - 0.5) * uTextW * 0.01;
    vec3 to = uCenter + vec3(aTarget.x * uTextW, aTarget.y * uTextW, aTarget.z);
    vec3 bump = (aRand.xyz - 0.5) * uTextW * 0.55 * sin(e * 3.14159);
    p = mix(from, to, e) + bump + (aRand.xyz - 0.5) * 0.012 * m;
    a = 0.75 + 0.25 * sin(uTime * 3.0 + aRand.w * 40.0) * m;
    sz = mix(0.9, 0.75, m);
    hot = (1.0 - m) * 0.6;
  }
  // dispersal while the camera flies through the lettering
  p += (aRand.xyz - 0.5) * 2.0 * uDisperse * uTextW * 1.4 + vec3(0.0, 0.0, uDisperse * uTextW * 0.8 * aRand.w);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float size = uSize * sz * (0.7 + 0.6 * aRand.w) * mix(1.0, 7.0, uHalo);
  gl_PointSize = clamp(size * uScale / max(0.1, -mv.z), 1.0, 90.0);
  vA = a * uAlpha * mix(1.0, 0.07, uHalo) * (1.0 - uDisperse);
  if (mv.z > -0.3) vA = 0.0;
  vHot = hot;
}`;
const FRAG = /* glsl */ `
uniform vec3 uColor; varying float vA; varying float vHot;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float f = smoothstep(0.5, 0.0, d);
  f *= f;
  gl_FragColor = vec4(uColor * (1.0 + vHot * 1.6), f * vA);
}`;

/** Draw "Caren" once: sample its pixels as particle targets, and paint a glowing copy for the crisp finish. */
function buildText() {
  const W = 1100, H = 360;
  const font = `italic 500 250px "Cormorant Garamond", "Playfair Display", Georgia, serif`;
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const g = c.getContext("2d")!;
  g.font = font; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#fff";
  g.fillText("Caren", W / 2, H / 2 + 14);
  const d = g.getImageData(0, 0, W, H).data;
  const pts: number[] = [];
  for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) if (d[(y * W + x) * 4 + 3] > 140) pts.push(x, y);

  const c2 = document.createElement("canvas");
  c2.width = W; c2.height = H;
  const g2 = c2.getContext("2d")!;
  g2.font = font; g2.textAlign = "center"; g2.textBaseline = "middle";
  g2.shadowColor = "rgba(255,206,130,.95)"; g2.shadowBlur = 34; g2.fillStyle = "#fff1d6";
  g2.fillText("Caren", W / 2, H / 2 + 14);
  g2.shadowBlur = 12; g2.fillText("Caren", W / 2, H / 2 + 14);
  const tex = new THREE.CanvasTexture(c2);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return { pts, W, H, tex };
}

export default function Prologue({ env, ready, skip, onPhase }: {
  env: EnvRef; ready: boolean; skip: boolean; onPhase: (p: "flash" | "done") => void;
}) {
  const [showBtn, setShowBtn] = useState(false);
  const [fade, setFade] = useState(false);
  const [showFx, setShowFx] = useState(true);
  const cb = useRef(onPhase);
  cb.current = onPhase;

  const { geometry, tex, ratio } = useMemo(() => {
    const t = buildText();
    const target = new Float32Array(N * 3), idx = new Float32Array(N), rand = new Float32Array(N * 4);
    const count = t.pts.length / 2;
    for (let i = 0; i < N; i++) {
      const j = Math.floor(Math.random() * count);
      target[i * 3] = t.pts[j * 2] / t.W - 0.5;
      target[i * 3 + 1] = -(t.pts[j * 2 + 1] / t.H - 0.5) * (t.H / t.W);
      target[i * 3 + 2] = (Math.random() - 0.5) * 0.15;
      idx[i] = i / (N - 1);
      for (let k = 0; k < 4; k++) rand[i * 4 + k] = Math.random();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    g.setAttribute("aTarget", new THREE.BufferAttribute(target, 3));
    g.setAttribute("aIdx", new THREE.BufferAttribute(idx, 1));
    g.setAttribute("aRand", new THREE.BufferAttribute(rand, 4));
    return { geometry: g, tex: t.tex, ratio: t.H / t.W };
  }, []);

  const mats = useMemo(() => {
    const make = (halo: number) => new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: FRAG,
      transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 }, uStartX: { value: 0 }, uL: { value: 1 }, uTrail: { value: 1 }, uSpeed: { value: 1 },
        uMorphT: { value: MORPH }, uTextW: { value: 5 }, uDisperse: { value: 0 }, uScale: { value: 400 },
        uSize: { value: 0.03 }, uAlpha: { value: 1 }, uHalo: { value: halo },
        uCenter: { value: new THREE.Vector3() }, uColor: { value: new THREE.Color("#ffd9a0") },
      },
    });
    return [make(0), make(1)];
  }, []);

  const textMat = useRef<THREE.MeshBasicMaterial>(null);
  const textMesh = useRef<THREE.Mesh>(null);
  const st = useRef({ t0: -1, phase: "intro" as "intro" | "ready" | "opening" | "done", wantOpen: false, openT0: 0, flashed: false, done: false });

  useFrame(({ clock, camera, size, pointer }) => {
    const s = st.current;
    if (!ready) return;
    const now = clock.elapsedTime;
    if (s.t0 < 0) s.t0 = now;
    const e = env.current;

    // hash links and reduced motion skip straight to the lit room
    if (skip && !s.done) {
      Object.assign(e, { window: 1, lamps: 1, bulbs: 1, day: 1, sash: 1, flood: 0 });
      s.done = true; s.phase = "done"; setShowFx(false);
      cb.current("done");
      return;
    }

    const aspect = size.width / size.height;
    const dFinal = Math.max(7.4, 1.9 / (TAN * aspect));
    const camZ0 = WINDOW.z + dFinal + 9.6, camZf = WINDOW.z + dFinal;
    const textZ = camZ0 - 8;
    const halfW = 8 * TAN * aspect;
    const textW = Math.min(6, halfW * 1.56);
    const t = now - s.t0;
    const p = clamp01((t - T_ZOOM) / ZOOM);

    /* ---- the light trail and the lettering ---- */
    if (showFx) {
      const startX = WINDOW.x - (halfW + 0.9);
      const L = WINDOW.x - startX;
      const speed = L / TRAVEL;
      const dpr = Math.min(window.devicePixelRatio, 2);
      for (const m of mats) {
        const u = m.uniforms;
        u.uTime.value = Math.max(0, t - LEAD);
        u.uStartX.value = startX; u.uL.value = L; u.uSpeed.value = speed; u.uTrail.value = speed * TRAIL;
        u.uTextW.value = textW; u.uCenter.value.set(WINDOW.x, 6.1, textZ);
        u.uDisperse.value = ss(0.02, 0.55, p);
        u.uScale.value = (size.height * dpr) / (2 * TAN);
        u.uSize.value = 0.034 * (textW / 6);
      }
      if (textMesh.current) {
        textMesh.current.position.set(WINDOW.x, 6.1, textZ + 0.02);
        textMesh.current.scale.set(textW, textW * ratio, 1);
      }
      if (textMat.current) textMat.current.opacity = ss(T_FORM - 0.5, T_FORM + 0.3, t) * (1 - ss(0.0, 0.5, p));
      if (p > 0.6) setShowFx(false);
    }

    /* ---- room lighting and camera ---- */
    if (s.phase === "intro" || s.phase === "ready") {
      e.window = 0.1 * ss(T_FORM - 0.5, T_FORM + 1, t) + 0.9 * ss(0.12, 0.95, p);
      e.lamps = 0.9 * ss(0.55, 1, p);
      e.bulbs = 0.9 * ss(0.4, 1, p);
      e.day = 0; e.sash = 0; e.flood = 0;
      if (s.phase === "intro" && t >= T_READY) { s.phase = "ready"; setShowBtn(true); }
      if (s.wantOpen && s.phase === "ready") { s.phase = "opening"; s.openT0 = now; setFade(true); }
    }
    if (s.phase === "opening" || s.phase === "done") {
      const tau = now - s.openT0;
      e.sash = easeInOutCubic(clamp01(tau / 1.6));
      e.flood = tau < DONE_AT ? ss(0.3, 1.5, tau) : Math.max(0, 1 - (tau - DONE_AT) / 1.6);
      e.day = ss(0.8, 1.9, tau);
      e.window = 0.9 + 0.1 * e.sash; e.lamps = 0.9 + 0.1 * e.day; e.bulbs = 0.9 + 0.1 * e.day;
      if (s.phase === "opening") {
        if (tau >= FLASH_AT && !s.flashed) { s.flashed = true; cb.current("flash"); }
        if (tau >= DONE_AT) { s.phase = "done"; s.done = true; setShowBtn(false); cb.current("done"); }
      }
    }

    if (!s.done) {
      const ez = easeInOutCubic(p);
      let x = WINDOW.x, y = 6.0 + (5.3 - 6.0) * ez, z = camZ0 + (camZf - camZ0) * ez;
      if (s.phase === "ready" || s.phase === "opening") { x += pointer.x * 0.18; y += pointer.y * 0.08; }
      if (s.phase === "opening") z -= 0.9 * easeOut(clamp01((now - s.openT0) / DONE_AT));
      camera.position.set(x, y, z);
      camera.lookAt(WINDOW.x, 6.15 + (5.35 - 6.15) * easeInOutCubic(p), WINDOW.z);
    }
  });

  return (
    <>
      {showFx && (
        <>
          <points geometry={geometry} material={mats[1]} frustumCulled={false} renderOrder={19} />
          <points geometry={geometry} material={mats[0]} frustumCulled={false} renderOrder={20} />
          <mesh ref={textMesh} renderOrder={18}>
            <planeGeometry args={[1, 1]} />
            <meshBasicMaterial ref={textMat} map={tex} transparent opacity={0} depthWrite={false} depthTest={false} blending={THREE.AdditiveBlending} />
          </mesh>
        </>
      )}
      {showBtn && (
        <Html position={[WINDOW.x, 4.45, WINDOW.z + 1.3]} center zIndexRange={[30, 0]}>
          <button className={"openbtn" + (fade ? " out" : "")} onClick={() => { st.current.wantOpen = true; }}>
            Open here
          </button>
        </Html>
      )}
    </>
  );
}
