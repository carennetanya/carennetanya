"use client";

import * as THREE from "three";
import { Canvas, useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import { useMemo, useRef } from "react";

/*
 * The intro: a dark blue night sky with clouds, the camera tilts down and sinks through them over a
 * snowy 3D city dressed for Christmas, flies along the avenue to a traffic light that goes
 * red, yellow, green, and the green lens shows a "C" made of Christmas ornaments.
 * Everything is drawn with code (no images or video).
 */

// ---------------------------------------------------------------- timeline (seconds)
export const T_DESC0 = 11.6; // the words in the clouds are done; now the camera tilts down and sinks
export const T_DESC1 = 20.6; // it reaches the traffic light
const T_PUSH1 = 25.4; // end of the slow push-in on the green lens
export const T_YELLOW = 21.8;
export const T_GREEN = 23.3;
export const T_C0 = 23.8; // the ornament "C" is built
const T_C1 = 25.8;
export const T_FLASH0 = 26.0; // the green glow takes over the screen
export const INTRO_LEN = 28.0;

const FOG_COLOR = "#0b1a40";
const FOG_D = 0.0034;
const XMAS = ["#ff3b3b", "#ffd24a", "#5bff8a", "#4da3ff", "#ff8ad8", "#fff1c0"].map((c) => new THREE.Color(c));

const V = THREE.Vector3;
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const ss = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const easeInOutSine = (x: number) => -(Math.cos(Math.PI * x) - 1) / 2;
const easeInOutCubic = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const easeOutBack = (x: number) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Uniforms = { uTime: { value: number }; uPx: { value: number }; uCam: { value: THREE.Vector3 } };

// ---------------------------------------------------------------- the traffic light is where the camera ends up
const LIGHT = new V(4.5, 6.4, -8);
const LENS_Y = [0.8, 0, -0.8]; // red, yellow, green, relative to the head

// ---------------------------------------------------------------- textures
function canvasTexture(w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  draw(c.getContext("2d")!, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

const glowTexture = () => canvasTexture(128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.25, "rgba(255,255,255,.5)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
});

const cloudTexture = () => canvasTexture(256, 128, (g) => {
  const r = rng(7);
  for (let i = 0; i < 16; i++) {
    const x = 34 + r() * 188, y = 40 + r() * 48, rad = 20 + r() * 34;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, "rgba(255,255,255,.5)"); gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill();
  }
});

const roadTexture = () => {
  const t = canvasTexture(256, 512, (g, w, h) => {
    g.fillStyle = "#1b2137"; g.fillRect(0, 0, w, h);
    const r = rng(3);
    // wheel tracks, a little darker and wetter
    g.fillStyle = "rgba(0,0,0,.2)";
    for (const x of [0.2, 0.36, 0.64, 0.8]) g.fillRect(x * w - 9, 0, 18, h);
    // snow dusting
    for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(215,226,255,${0.05 + r() * 0.22})`; g.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 3); }
    // lane lines: solid at the edges, dashed in the middle (the texture is 16 wide and 20 long)
    g.fillStyle = "rgba(235,238,255,.75)";
    g.fillRect(w * 0.065, 0, 4, h); g.fillRect(w * 0.935 - 4, 0, 4, h);
    g.fillStyle = "rgba(255,220,120,.85)";
    for (let i = 0; i < 2; i++) g.fillRect(w / 2 - 3, i * (h / 2) + 20, 6, h / 2 - 150);
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
};

const lensTexture = () => canvasTexture(128, 128, (g) => {
  g.fillStyle = "#000"; g.fillRect(0, 0, 128, 128);
  g.fillStyle = "#fff";
  for (let y = 5; y < 128; y += 9) for (let x = ((y / 9) % 2) * 4.5 + 5; x < 128; x += 9) { g.beginPath(); g.arc(x, y, 3.3, 0, 7); g.fill(); }
});

// ---------------------------------------------------------------- the "C" made of ornaments
function drawC(g: CanvasRenderingContext2D, p: number) {
  const W = 512;
  g.clearRect(0, 0, W, W);
  if (p <= 0) return;
  const cx = 256, cy = 258, R = 150;
  const a0 = 0.36 * Math.PI, a1 = 1.64 * Math.PI, span = a1 - a0;
  const upto = a0 + span * clamp01(p / 0.8);
  const r = rng(5);
  g.lineCap = "round";
  // a dark pine garland under the baubles, with an outline so it stands out from the green lens
  g.strokeStyle = "#021208"; g.lineWidth = 86; g.beginPath(); g.arc(cx, cy, R, a0, upto); g.stroke();
  g.strokeStyle = "#16592f"; g.lineWidth = 70; g.beginPath(); g.arc(cx, cy, R, a0, upto); g.stroke();
  g.lineWidth = 2.6;
  for (let i = 0; i < 520; i++) {
    const a = a0 + r() * span, off = (r() - 0.5) * 76, len = 9 + r() * 12, dir = a + (r() - 0.5) * 1.8, light = r() < 0.5;
    if (a > upto) continue;
    const x = cx + Math.cos(a) * (R + off), y = cy + Math.sin(a) * (R + off);
    g.strokeStyle = light ? "#3dbd6e" : "#0b3a1e";
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(dir) * len, y + Math.sin(dir) * len); g.stroke();
  }
  // the baubles are the stroke of the letter: eight in a row, popping in as the garland reaches them
  const bc = ["#e63946", "#f6c445", "#4da3ff", "#f4f1ea", "#2ec27e", "#c23fd1", "#ff8a3d", "#7be0ff"];
  const N = 8, rad0 = 34;
  for (let i = 0; i < N; i++) {
    const a = a0 + span * (i / (N - 1));
    const k = clamp01((upto - a + 0.04) / 0.35);
    if (k <= 0) continue;
    const x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R, rad = rad0 * easeOutBack(k);
    const col = bc[i % bc.length];
    g.save(); g.translate(x, y); g.rotate(a + Math.PI / 2);
    g.fillStyle = "#f2c14e"; g.fillRect(-6, -rad - 9, 12, 10);
    g.strokeStyle = "#f2c14e"; g.lineWidth = 2.4; g.beginPath(); g.arc(0, -rad - 12, 4.5, 0, 7); g.stroke();
    g.restore();
    g.save(); g.shadowColor = col; g.shadowBlur = 22;
    const gr = g.createRadialGradient(x - rad * 0.35, y - rad * 0.4, rad * 0.08, x, y, rad);
    gr.addColorStop(0, "#ffffff"); gr.addColorStop(0.22, col); gr.addColorStop(1, "#160a14");
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, Math.max(0.1, rad), 0, 7); g.fill(); g.restore();
    // a thin band of glitter across each bauble
    g.strokeStyle = "rgba(255,255,255,.55)"; g.lineWidth = 3;
    g.beginPath(); g.arc(x, y, Math.max(0.1, rad * 0.62), a + 0.5, a + 1.5); g.stroke();
  }
  // fairy lights in the gaps
  const cols = ["#fff2a8", "#ff8a8a", "#9dffc4", "#9cc8ff"];
  for (let i = 0; i < N - 1; i++) {
    const a = a0 + span * ((i + 0.5) / (N - 1));
    if (a > upto) break;
    const x = cx + Math.cos(a) * (R + 40 * (i % 2 ? 1 : -1)), y = cy + Math.sin(a) * (R + 40 * (i % 2 ? 1 : -1));
    g.save(); g.shadowColor = cols[i % 4]; g.shadowBlur = 16; g.fillStyle = cols[i % 4]; g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); g.restore();
  }
  if (p > 0.84) {
    const k = easeOutBack(clamp01((p - 0.84) / 0.16));
    // a gold star at the upper end
    const sa = a1 + 0.3, sx = cx + Math.cos(sa) * (R + 4), sy = cy + Math.sin(sa) * (R + 4);
    g.save(); g.translate(sx, sy); g.scale(k, k); g.rotate(-0.25);
    g.shadowColor = "#ffd36a"; g.shadowBlur = 26; g.fillStyle = "#ffd75e"; g.beginPath();
    for (let i = 0; i < 10; i++) { const rad = i % 2 ? 13 : 32, an = (i / 10) * Math.PI * 2 - Math.PI / 2; g.lineTo(Math.cos(an) * rad, Math.sin(an) * rad); }
    g.closePath(); g.fill(); g.restore();
    // a red bow at the lower end
    const ba = a0 - 0.3, bx = cx + Math.cos(ba) * (R + 4), by = cy + Math.sin(ba) * (R + 4);
    g.save(); g.translate(bx, by); g.scale(k, k); g.fillStyle = "#d9262f"; g.shadowColor = "#ff5a5a"; g.shadowBlur = 14;
    for (const sg of [-1, 1]) { g.save(); g.rotate(sg * 0.35); g.beginPath(); g.ellipse(sg * 22, 0, 24, 14, 0, 0, 7); g.fill(); g.restore(); }
    g.beginPath(); g.arc(0, 0, 10, 0, 7); g.fillStyle = "#a81c24"; g.fill();
    g.fillStyle = "#d9262f"; g.fillRect(-13, 7, 9, 30); g.fillRect(4, 7, 9, 30); g.restore();
  }
}

// ---------------------------------------------------------------- shared shader pieces
function pointsMaterial(U: Uniforms, twinkle: number) {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: U.uTime, uPx: U.uPx, uFogD: { value: FOG_D }, uTw: { value: twinkle } },
    vertexShader: /* glsl */ `
      attribute vec3 aColor; attribute float aPhase; attribute float aSize;
      uniform float uTime; uniform float uPx; uniform float uFogD; uniform float uTw;
      varying vec3 vC; varying float vA;
      void main(){
        vec4 mv = modelViewMatrix * vec4(position,1.0);
        float d = max(1.0, -mv.z);
        float tw = 1.0 - uTw + uTw*(0.5 + 0.5*sin(uTime*(1.4+fract(aPhase*7.0)*2.4)+aPhase*40.0));
        vC = aColor * (0.55 + 0.9*tw);
        vA = exp(-uFogD*uFogD*d*d*0.55);
        gl_PointSize = clamp(aSize*uPx/d, 1.5, 26.0);
        gl_Position = projectionMatrix*mv;
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vC; varying float vA;
      void main(){
        float r = length(gl_PointCoord-0.5)*2.0;
        float a = smoothstep(1.0, 0.0, r); a = a*a;
        gl_FragColor = vec4(vC*(0.7+a), a*vA);
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
}

function pointsGeometry(list: { p: [number, number, number]; c: THREE.Color; s: number }[]) {
  const n = list.length, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), ph = new Float32Array(n), sz = new Float32Array(n);
  list.forEach((o, i) => { pos.set(o.p, i * 3); col.set([o.c.r, o.c.g, o.c.b], i * 3); ph[i] = (i * 0.6180339) % 1; sz[i] = o.s; });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("aColor", new THREE.BufferAttribute(col, 3));
  g.setAttribute("aPhase", new THREE.BufferAttribute(ph, 1));
  g.setAttribute("aSize", new THREE.BufferAttribute(sz, 1));
  return g;
}

// ---------------------------------------------------------------- sky, stars, clouds, snow
function Sky({ U }: { U: Uniforms }) {
  const mesh = useRef<THREE.Mesh>(null);
  const mat = useMemo(() => new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { uTime: U.uTime },
    vertexShader: "varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }",
    fragmentShader: /* glsl */ `
      varying vec3 vD; uniform float uTime;
      void main(){
        vec3 d = normalize(vD);
        float h = d.y;
        vec3 top = vec3(0.012,0.035,0.125);
        vec3 mid = vec3(0.035,0.10,0.27);
        vec3 hor = vec3(0.043,0.102,0.251);
        vec3 col = mix(hor, mid, smoothstep(0.0, 0.25, h));
        col = mix(col, top, smoothstep(0.2, 0.85, h));
        col = mix(col, hor*0.8, smoothstep(0.0, -0.35, h));
        vec3 moon = normalize(vec3(0.36,0.36,-0.86));
        float md = max(dot(d, moon), 0.0);
        col += vec3(0.30,0.40,0.80)*pow(md, 10.0)*0.22;
        col += vec3(0.55,0.65,1.0)*pow(md, 120.0)*0.55;
        col = mix(col, vec3(0.93,0.96,1.0), smoothstep(0.99935, 0.99965, md));
        gl_FragColor = vec4(col, 1.0);
      }`,
  }), [U]);
  useFrame(({ camera }) => { mesh.current?.position.copy(camera.position); });
  return (
    <mesh ref={mesh} renderOrder={-20} frustumCulled={false}>
      <sphereGeometry args={[900, 32, 16]} />
      <primitive object={mat} attach="material" />
    </mesh>
  );
}

function Stars({ U }: { U: Uniforms }) {
  const mesh = useRef<THREE.Points>(null);
  const [geo, mat] = useMemo(() => {
    const r = rng(21), n = 700, pos = new Float32Array(n * 3), ph = new Float32Array(n), sz = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const a = r() * Math.PI * 2, y = 0.05 + r() * 0.95, rad = Math.sqrt(1 - y * y);
      pos.set([Math.cos(a) * rad * 800, y * 800, Math.sin(a) * rad * 800], i * 3);
      ph[i] = r(); sz[i] = 1.3 + r() * 2.2;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aPhase", new THREE.BufferAttribute(ph, 1));
    g.setAttribute("aSize", new THREE.BufferAttribute(sz, 1));
    const m = new THREE.ShaderMaterial({
      uniforms: { uTime: U.uTime },
      vertexShader: /* glsl */ `
        attribute float aPhase; attribute float aSize; uniform float uTime; varying float vB;
        void main(){ vB = 0.45 + 0.55*sin(uTime*(0.8+aPhase*2.0)+aPhase*50.0); gl_PointSize = aSize; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
      fragmentShader: "varying float vB; void main(){ float r=length(gl_PointCoord-0.5)*2.0; gl_FragColor = vec4(vec3(0.8,0.88,1.0), smoothstep(1.0,0.2,r)*vB); }",
      transparent: true, depthWrite: false, fog: false,
    });
    return [g, m] as const;
  }, [U]);
  useFrame(({ camera }) => { mesh.current?.position.copy(camera.position); });
  return <points ref={mesh} geometry={geo} material={mat} frustumCulled={false} renderOrder={-19} />;
}

function Clouds() {
  const group = useRef<THREE.Group>(null);
  const items = useMemo(() => {
    const tex = cloudTexture(), r = rng(9), out: THREE.Sprite[] = [];
    for (let i = 0; i < 50; i++) {
      const lit = r() < 0.3;
      const m = new THREE.SpriteMaterial({ map: tex, color: lit ? "#8296d8" : "#1c2a5c", transparent: true, opacity: lit ? 0.22 + r() * 0.2 : 0.4 + r() * 0.3, depthWrite: false, fog: false });
      const s = new THREE.Sprite(m);
      const w = 70 + r() * 150;
      s.scale.set(w, w * (0.34 + r() * 0.2), 1);
      s.position.set((r() - 0.5) * 420, 62 + r() * 112, -40 + r() * 400);
      out.push(s);
    }
    return out;
  }, []);
  useFrame((_, dt) => {
    for (const s of items) { s.position.x += dt * (1.2 + s.scale.x * 0.01); if (s.position.x > 220) s.position.x = -220; }
  });
  return <group ref={group}>{items.map((s, i) => <primitive key={i} object={s} />)}</group>;
}

function Snow({ U, count }: { U: Uniforms; count: number }) {
  const [geo, mat] = useMemo(() => {
    const r = rng(33), pos = new Float32Array(count * 3), sp = new Float32Array(count), sz = new Float32Array(count);
    for (let i = 0; i < count; i++) { pos.set([r(), r(), r()], i * 3); sp[i] = 0.6 + r() * 0.9; sz[i] = 0.05 + r() * 0.1; }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aSpeed", new THREE.BufferAttribute(sp, 1));
    g.setAttribute("aSize", new THREE.BufferAttribute(sz, 1));
    const m = new THREE.ShaderMaterial({
      uniforms: { uTime: U.uTime, uPx: U.uPx, uCam: U.uCam, uBox: { value: new THREE.Vector3(70, 46, 70) } },
      vertexShader: /* glsl */ `
        attribute float aSpeed; attribute float aSize;
        uniform float uTime; uniform float uPx; uniform vec3 uCam; uniform vec3 uBox; varying float vA;
        void main(){
          vec3 q = position;
          q.y = fract(q.y - uTime*aSpeed*0.05);
          q.x = fract(q.x + sin(uTime*0.6 + position.z*30.0)*0.012 + uTime*0.006);
          q.z = fract(q.z + cos(uTime*0.5 + position.x*30.0)*0.01);
          vec3 w = uCam + (q-0.5)*uBox;
          vec4 mv = viewMatrix*vec4(w,1.0);
          float d = max(0.5, -mv.z);
          vA = smoothstep(0.0,0.08,q.y)*smoothstep(1.0,0.92,q.y);
          gl_PointSize = clamp(aSize*uPx/d, 1.2, 12.0);
          gl_Position = projectionMatrix*mv;
        }`,
      fragmentShader: "varying float vA; void main(){ float r=length(gl_PointCoord-0.5)*2.0; gl_FragColor = vec4(vec3(0.93,0.96,1.0), smoothstep(1.0,0.35,r)*0.85*vA); }",
      transparent: true, depthWrite: false,
    });
    return [g, m] as const;
  }, [U, count]);
  return <points geometry={geo} material={mat} frustumCulled={false} renderOrder={30} />;
}

// ---------------------------------------------------------------- the city
const CROSS = [-30, 40, 110, 180, 250, 320]; // cross streets (z)
const isCross = (z: number, half: number) => CROSS.some((c) => Math.abs(z - c) < 8.5 + half);
const LAMP_Z = Array.from({ length: 14 }, (_, i) => 26 + i * 28);
// a few more lamps and trees along the last stretch to the traffic light (no garlands across: the camera passes there)
const EXTRA_LAMP_Z = [8, -22, -46, -70];
const EXTRA_TREE_Z = [21, -19, -43, -67];
const ALL_LAMP_Z = [...LAMP_Z, ...EXTRA_LAMP_Z];

interface Building { cx: number; cz: number; w: number; d: number; h: number; seed: number; side: number; col: number; inner: number }

function makeBuildings(): Building[] {
  const r = rng(11), out: Building[] = [];
  for (const side of [-1, 1]) {
    let z = -170;
    while (z < 360) {
      const d = 12 + r() * 10, zc = z + d / 2;
      if (!isCross(zc, d / 2)) {
        let x = 11;
        for (let col = 0; col < 4; col++) {
          const w = 12 + r() * 8, inner = x + (col === 0 ? r() * 0.5 : r() * 2);
          const h = 12 + Math.pow(r(), 1.4) * (col === 0 ? 34 : 48 + col * 8);
          out.push({ cx: side * (inner + w / 2), cz: zc, w, d: d - 0.6, h, seed: r(), side, col, inner });
          x = inner + w + 1 + r() * 2;
        }
      }
      z += d + 1.0 + r() * 1.2;
    }
  }
  return out;
}

function Buildings({ U, list }: { U: Uniforms; list: Building[] }) {
  const mesh = useMemo(() => {
    const geo = new THREE.BoxGeometry(1, 1, 1);
    geo.translate(0, 0.5, 0);
    const info = new Float32Array(list.length * 3);
    const mat = new THREE.ShaderMaterial({
      uniforms: { uTime: U.uTime, uFog: { value: new THREE.Color(FOG_COLOR) }, uFogD: { value: FOG_D } },
      vertexShader: /* glsl */ `
        attribute vec3 aInfo; varying vec3 vW; varying vec3 vN; varying float vSeed; varying float vDist;
        void main(){
          vec4 wp = modelMatrix * instanceMatrix * vec4(position,1.0);
          vW = wp.xyz; vN = normal; vSeed = aInfo.x;
          vec4 mv = viewMatrix*wp; vDist = -mv.z;
          gl_Position = projectionMatrix*mv;
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uFog; uniform float uFogD; uniform float uTime;
        varying vec3 vW; varying vec3 vN; varying float vSeed; varying float vDist;
        float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
        void main(){
          float seed = floor(vSeed*4096.0+0.5)/4096.0;
          vec3 base = mix(vec3(0.075,0.10,0.21), vec3(0.17,0.12,0.19), fract(seed*7.3));
          base = mix(base, vec3(0.11,0.15,0.25), step(0.7, fract(seed*3.1)));
          vec3 col;
          if (vN.y > 0.5) {
            col = vec3(0.74,0.82,0.96) * (0.6 + 0.18*h(floor(vW.xz*0.6)));
          } else {
            bool alongZ = abs(vN.x) > 0.5;
            float side = alongZ ? vW.z : vW.x;
            vec2 g = vec2(side/3.0, vW.y/3.4);
            vec2 cell = floor(g); vec2 f = fract(g);
            float win = step(0.2,f.x)*step(f.x,0.8)*step(0.26,f.y)*step(f.y,0.82);
            float r = h(cell + seed*37.0 + (alongZ?11.0:0.0));
            float lit = step(vW.y < 4.0 ? 0.3 : 0.5, r);
            vec3 w = vec3(1.0,0.78,0.42);
            float c = h(cell*1.7 + seed*11.0);
            if (c > 0.92) w = vec3(1.0,0.25,0.25); else if (c > 0.85) w = vec3(0.35,1.0,0.5); else if (c > 0.79) w = vec3(0.45,0.65,1.0);
            col = base * (0.55 + 0.6*vN.x*vN.x);
            col *= 0.6 + 0.4*smoothstep(0.0, 14.0, vW.y);
            vec3 glass = mix(col*0.55, w*(0.75+0.45*h(cell+3.0)), lit);
            col = mix(col, glass, win);
            // sills catch the snow
            col = mix(col, vec3(0.7,0.78,0.92)*0.55, step(f.y,0.2)*step(0.18,f.x)*step(f.x,0.82)*0.7*step(0.6,h(cell+9.0)));
          }
          float fogF = 1.0 - exp(-uFogD*uFogD*vDist*vDist);
          gl_FragColor = vec4(mix(col, uFog, fogF), 1.0);
        }`,
    });
    const m = new THREE.InstancedMesh(geo, mat, list.length);
    const mx = new THREE.Matrix4();
    list.forEach((b, i) => {
      mx.compose(new V(b.cx, 0, b.cz), new THREE.Quaternion(), new V(b.w, b.h, b.d));
      m.setMatrixAt(i, mx);
      info[i * 3] = b.seed;
    });
    geo.setAttribute("aInfo", new THREE.InstancedBufferAttribute(info, 3));
    m.frustumCulled = false;
    return m;
  }, [U, list]);
  return <primitive object={mesh} />;
}

function Lights({ U, list }: { U: Uniforms; list: Building[] }) {
  const [geo, mat] = useMemo(() => {
    const pts: { p: [number, number, number]; c: THREE.Color; s: number }[] = [];
    let k = 0;
    const add = (x: number, y: number, z: number, s = 0.55) => { pts.push({ p: [x, y, z], c: XMAS[k++ % XMAS.length], s }); };
    for (const b of list) {
      if (b.col > 1) continue;
      const x0 = b.cx - b.w / 2, x1 = b.cx + b.w / 2, z0 = b.cz - b.d / 2, z1 = b.cz + b.d / 2, y = b.h + 0.25;
      for (let x = x0; x <= x1; x += 1.7) { add(x, y, z0); add(x, y, z1); }
      for (let z = z0; z <= z1; z += 1.7) { add(x0, y, z); add(x1, y, z); }
      if (b.col === 0) {
        const fx = b.side * b.inner * 0.995;
        for (let yy = 2.2; yy < b.h; yy += 2.0) { add(fx, yy, z0 + 0.4, 0.5); add(fx, yy, z1 - 0.4, 0.5); }
        // a string along the first floor
        for (let z = z0 + 1; z < z1; z += 1.6) add(fx, 4.4 + Math.sin(((z - z0) / (z1 - z0)) * Math.PI * 4) * 0.35, z, 0.45);
      }
    }
    return [pointsGeometry(pts), pointsMaterial(U, 0.8)] as const;
  }, [U, list]);
  return <points geometry={geo} material={mat} frustumCulled={false} renderOrder={12} />;
}

/** Everything that sits on the street: road, snow, lamps, trees, wreaths, garlands, crosswalk. */
function Street({ U, list }: { U: Uniforms; list: Building[] }) {
  const road = useMemo(() => {
    const t = roadTexture();
    t.repeat.set(1, 560 / 20);
    return t;
  }, []);

  // lamps
  const lamps = useMemo(() => {
    const pole = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.09, 0.13, 8.2, 8), new THREE.MeshStandardMaterial({ color: "#232b40", metalness: 0.5, roughness: 0.5 }), ALL_LAMP_Z.length * 2);
    const head = new THREE.InstancedMesh(new THREE.BoxGeometry(0.9, 0.16, 0.36), new THREE.MeshBasicMaterial({ color: "#ffe6ac" }), ALL_LAMP_Z.length * 2);
    const mx = new THREE.Matrix4();
    let i = 0;
    for (const s of [-1, 1]) for (const z of ALL_LAMP_Z) {
      mx.makeTranslation(s * 8.4, 4.1, z); pole.setMatrixAt(i, mx);
      mx.makeTranslation(s * 7.9, 8.2, z); head.setMatrixAt(i, mx);
      i++;
    }
    pole.frustumCulled = false; head.frustumCulled = false;
    return [pole, head] as const;
  }, []);

  // trees
  const trees = useMemo(() => {
    const zs = [...LAMP_Z.map((z) => z - 14), ...EXTRA_TREE_Z];
    const n = zs.length * 2;
    const mats = [new THREE.MeshStandardMaterial({ color: "#1f6a3b", emissive: "#0b3a1c", emissiveIntensity: 0.7, roughness: 0.9, flatShading: true }), new THREE.MeshStandardMaterial({ color: "#26794a", emissive: "#0d4421", emissiveIntensity: 0.7, roughness: 0.9, flatShading: true }), new THREE.MeshStandardMaterial({ color: "#2f8a52", emissive: "#10501f", emissiveIntensity: 0.7, roughness: 0.9, flatShading: true })];
    const layers = [[1.55, 2.4, 1.2], [1.2, 2.1, 2.7], [0.85, 1.8, 4.0]].map(([rad, h, y], li) => {
      const m = new THREE.InstancedMesh(new THREE.ConeGeometry(rad, h, 9), mats[li], n);
      m.frustumCulled = false;
      return { m, y };
    });
    const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.2, 0.25, 1.2, 8), new THREE.MeshStandardMaterial({ color: "#4a2c18", roughness: 1 }), n);
    const star = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.32, 0), new THREE.MeshBasicMaterial({ color: "#ffd36a" }), n);
    const mx = new THREE.Matrix4();
    const pts: { p: [number, number, number]; c: THREE.Color; s: number }[] = [];
    const r = rng(77);
    let i = 0, k = 0;
    for (const s of [-1, 1]) for (const z of zs) {
      const x = s * 9.8;
      for (const L of layers) { mx.makeTranslation(x, L.y + 0.9, z); L.m.setMatrixAt(i, mx); }
      mx.makeTranslation(x, 0.6, z); trunk.setMatrixAt(i, mx);
      mx.makeTranslation(x, 5.15, z); star.setMatrixAt(i, mx);
      // ornaments and lights spiralling up
      for (let j = 0; j < 34; j++) {
        const f = j / 33, a = f * 11 + r(), rad = 1.5 * (1 - f) + 0.12;
        pts.push({ p: [x + Math.cos(a) * rad, 1.4 + f * 3.5, z + Math.sin(a) * rad], c: XMAS[k++ % XMAS.length], s: j % 5 === 0 ? 0.55 : 0.34 });
      }
      pts.push({ p: [x, 5.15, z], c: new THREE.Color("#ffd36a"), s: 1.6 });
      i++;
    }
    for (const L of layers) L.m.frustumCulled = false;
    trunk.frustumCulled = false; star.frustumCulled = false;
    return { layers: layers.map((l) => l.m), trunk, star, geo: pointsGeometry(pts), mat: pointsMaterial(U, 0.7) };
  }, [U]);

  // lamp glow + garlands strung across and along the street
  const strings = useMemo(() => {
    const pts: { p: [number, number, number]; c: THREE.Color; s: number }[] = [];
    const wire: number[] = [];
    let k = 0;
    const strand = (a: THREE.Vector3, b: THREE.Vector3, sag: number, step: number, size = 0.5) => {
      const len = a.distanceTo(b), n = Math.max(2, Math.round(len / step));
      let prev: THREE.Vector3 | null = null;
      for (let i = 0; i <= n; i++) {
        const f = i / n, p = a.clone().lerp(b, f);
        p.y -= sag * (1 - Math.pow(2 * f - 1, 2));
        if (i > 0 && i < n) pts.push({ p: [p.x, p.y, p.z], c: XMAS[k++ % XMAS.length], s: size });
        if (prev) wire.push(prev.x, prev.y, prev.z, p.x, p.y, p.z);
        prev = p;
      }
    };
    for (const z of LAMP_Z) strand(new V(-7.9, 8.3, z), new V(7.9, 8.3, z), 1.5, 1.25, 0.55);
    for (const s of [-1, 1]) for (let i = 0; i < LAMP_Z.length - 1; i++) strand(new V(s * 7.9, 8.2, LAMP_Z[i]), new V(s * 7.9, 8.2, LAMP_Z[i + 1]), 0.8, 1.2, 0.45);
    const glowPts = [];
    for (const s of [-1, 1]) for (const z of ALL_LAMP_Z) glowPts.push({ p: [s * 7.9, 8.0, z] as [number, number, number], c: new THREE.Color("#ffc878"), s: 5.5 });
    const wg = new THREE.BufferGeometry();
    wg.setAttribute("position", new THREE.Float32BufferAttribute(wire, 3));
    return { geo: pointsGeometry(pts), mat: pointsMaterial(U, 0.8), wire: wg, glow: pointsGeometry(glowPts), glowMat: pointsMaterial(U, 0.06) };
  }, [U]);

  // wreaths with bows on the first row of buildings
  const wreaths = useMemo(() => {
    const r = rng(5), sel = list.filter((b) => b.col === 0 && b.cz > -120 && b.cz < 330 && r() > 0.4);
    const ring = new THREE.InstancedMesh(new THREE.TorusGeometry(0.85, 0.24, 8, 22), new THREE.MeshStandardMaterial({ color: "#1d7440", roughness: 0.9 }), sel.length);
    const bow = new THREE.InstancedMesh(new THREE.SphereGeometry(0.28, 10, 8), new THREE.MeshBasicMaterial({ color: "#ff3b3b" }), sel.length);
    const mx = new THREE.Matrix4(), q = new THREE.Quaternion();
    sel.forEach((b, i) => {
      const x = b.side * (b.inner - 0.12), y = 5.4 + r() * 6;
      q.setFromEuler(new THREE.Euler(0, b.side > 0 ? -Math.PI / 2 : Math.PI / 2, 0));
      mx.compose(new V(x, y, b.cz), q, new V(1, 1, 1)); ring.setMatrixAt(i, mx);
      mx.makeTranslation(x - b.side * 0.1, y - 0.82, b.cz); bow.setMatrixAt(i, mx);
    });
    ring.frustumCulled = false; bow.frustumCulled = false;
    return [ring, bow] as const;
  }, [list]);

  const walkStripes = useMemo(() => Array.from({ length: 8 }, (_, i) => -7 + i * 2 + 0.5), []);

  return (
    <group>
      {/* snowy ground, road, sidewalks, cross streets */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 90]}>
        <planeGeometry args={[700, 700]} />
        <meshStandardMaterial color="#a9b7dc" roughness={1} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 90]}>
        <planeGeometry args={[16, 560]} />
        <meshStandardMaterial map={road} roughness={0.85} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 9.5, 0.15, 90]}>
          <boxGeometry args={[3, 0.3, 560]} />
          <meshStandardMaterial color="#cdd9f2" roughness={1} />
        </mesh>
      ))}
      {CROSS.map((z) => (
        <mesh key={z} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.34, z]}>
          <planeGeometry args={[320, 16]} />
          <meshStandardMaterial color="#1b2137" roughness={0.9} />
        </mesh>
      ))}
      {/* stop line and crosswalk in front of the traffic light */}
      <mesh position={[4, 0.06, -12.6]}><boxGeometry args={[8, 0.02, 0.45]} /><meshStandardMaterial color="#e9edf8" emissive="#6b7aa8" emissiveIntensity={0.35} /></mesh>
      {walkStripes.map((x) => (
        <mesh key={x} position={[x, 0.06, -17]}><boxGeometry args={[0.95, 0.02, 3.4]} /><meshStandardMaterial color="#e9edf8" emissive="#6b7aa8" emissiveIntensity={0.3} /></mesh>
      ))}

      <primitive object={lamps[0]} />
      <primitive object={lamps[1]} />
      {trees.layers.map((m, i) => <primitive key={i} object={m} />)}
      <primitive object={trees.trunk} />
      <primitive object={trees.star} />
      <points geometry={trees.geo} material={trees.mat} frustumCulled={false} renderOrder={12} />
      <lineSegments geometry={strings.wire} frustumCulled={false}><lineBasicMaterial color="#0a1028" /></lineSegments>
      <points geometry={strings.geo} material={strings.mat} frustumCulled={false} renderOrder={12} />
      <points geometry={strings.glow} material={strings.glowMat} frustumCulled={false} renderOrder={11} />
      <primitive object={wreaths[0]} />
      <primitive object={wreaths[1]} />
    </group>
  );
}

// ---------------------------------------------------------------- the traffic light
function TrafficLight({ U }: { U: Uniforms }) {
  const lens = useRef<(THREE.MeshStandardMaterial | null)[]>([null, null, null]);
  const halos = useRef<(THREE.SpriteMaterial | null)[]>([null, null, null]);
  const lamp = useRef<THREE.PointLight>(null);
  const cMat = useRef<THREE.MeshBasicMaterial>(null);
  const cMesh = useRef<THREE.Mesh>(null);
  const lastP = useRef(-1);
  const glow = useMemo(() => glowTexture(), []);
  const lensTex = useMemo(() => lensTexture(), []);
  const cTex = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 512;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }, []);
  const colors = ["#ff2a1a", "#ffb000", "#19ff6a"];
  const hood = useMemo(() => new THREE.CylinderGeometry(0.43, 0.43, 0.5, 28, 1, true, Math.PI / 2, Math.PI), []);

  // string of lights up the pole and along the arm
  const wrap = useMemo(() => {
    const pts: { p: [number, number, number]; c: THREE.Color; s: number }[] = [];
    let k = 0;
    for (let i = 0; i < 46; i++) { const f = i / 45, a = f * 24; pts.push({ p: [9.2 + Math.cos(a) * 0.24, 0.3 + f * 7.6, -8 + Math.sin(a) * 0.24], c: XMAS[k++ % XMAS.length], s: 0.3 }); }
    for (let i = 0; i < 22; i++) { const f = i / 21; pts.push({ p: [9.2 - f * 4.7, 8.28 - Math.sin(f * Math.PI) * 0.35, -7.8], c: XMAS[k++ % XMAS.length], s: 0.32 }); }
    return { geo: pointsGeometry(pts), mat: pointsMaterial(U, 0.7) };
  }, [U]);

  useFrame(({ camera }) => {
    const t = U.uTime.value;
    // the glow around a lens is strong from far away and eases off up close so the housing stays visible
    const near = 0.2 + 0.8 * clamp01((camera.position.distanceTo(LIGHT) - 4) / 12);
    const red = 1 - ss(T_YELLOW, T_YELLOW + 0.18, t);
    const yel = ss(T_YELLOW, T_YELLOW + 0.18, t) * (1 - ss(T_GREEN, T_GREEN + 0.18, t));
    const grn = ss(T_GREEN, T_GREEN + 0.25, t);
    const on = [red, yel, grn];
    on.forEach((o, i) => {
      const m = lens.current[i], h = halos.current[i];
      if (m) m.emissiveIntensity = 0.05 + o * 2.6;
      if (h) h.opacity = o * 0.85 * near;
    });
    if (lamp.current) {
      const c = red > 0.5 ? colors[0] : yel > 0.5 ? colors[1] : colors[2];
      lamp.current.color.set(c);
      lamp.current.intensity = 14 * Math.max(red, yel, grn);
    }
    // the ornament C is drawn up to the current progress
    const p = clamp01((t - T_C0) / (T_C1 - T_C0));
    if (p !== lastP.current && cTex.image) {
      lastP.current = p;
      drawC((cTex.image as HTMLCanvasElement).getContext("2d")!, p);
      cTex.needsUpdate = true;
    }
    if (cMesh.current) { const k = ss(0, 0.12, p); cMesh.current.scale.setScalar(0.8 + 0.2 * k); cMesh.current.visible = p > 0; }
    if (cMat.current) cMat.current.opacity = ss(0, 0.1, p);
  });

  return (
    <group>
      {/* mast */}
      <mesh position={[9.2, 4.2, -8]}><cylinderGeometry args={[0.16, 0.22, 8.4, 12]} /><meshStandardMaterial color="#1c2a2e" metalness={0.5} roughness={0.5} /></mesh>
      <mesh position={[6.85, 8.3, -8]}><boxGeometry args={[4.9, 0.2, 0.2]} /><meshStandardMaterial color="#1c2a2e" metalness={0.5} roughness={0.5} /></mesh>
      <mesh position={[4.5, 8.18, -8]}><boxGeometry args={[0.16, 0.5, 0.16]} /><meshStandardMaterial color="#1c2a2e" metalness={0.5} roughness={0.5} /></mesh>
      <mesh position={[9.2, 8.5, -8]}><boxGeometry args={[0.7, 0.16, 0.4]} /><meshStandardMaterial color="#e9f1ff" roughness={1} /></mesh>
      <points geometry={wrap.geo} material={wrap.mat} frustumCulled={false} renderOrder={13} />

      {/* head */}
      <group position={LIGHT.toArray()}>
        <mesh position={[0, 0, -0.34]}><boxGeometry args={[1.5, 3.3, 0.06]} /><meshStandardMaterial color="#0a1214" roughness={0.6} /></mesh>
        <RoundedBox args={[1.08, 2.9, 0.64]} radius={0.1} smoothness={4}>
          <meshStandardMaterial color="#13262a" metalness={0.35} roughness={0.45} />
        </RoundedBox>
        <mesh position={[0, 1.5, 0]}><boxGeometry args={[1.0, 0.14, 0.6]} /><meshStandardMaterial color="#eaf2ff" roughness={1} /></mesh>
        {LENS_Y.map((y, i) => (
          <group key={i} position={[0, y, 0]}>
            <mesh position={[0, 0, 0.33]}>
              <circleGeometry args={[0.34, 40]} />
              <meshStandardMaterial ref={(m) => { lens.current[i] = m; }} color="#050808" emissive={colors[i]} emissiveMap={lensTex} emissiveIntensity={0.05} roughness={0.35} />
            </mesh>
            <mesh geometry={hood} position={[0, 0, 0.52]} rotation={[Math.PI / 2, 0, 0]}>
              <meshStandardMaterial color="#0b1719" roughness={0.6} side={THREE.DoubleSide} />
            </mesh>
            <mesh position={[0, 0.44, 0.5]}><boxGeometry args={[0.7, 0.08, 0.4]} /><meshStandardMaterial color="#eaf2ff" roughness={1} /></mesh>
            <sprite position={[0, 0, 0.46]} scale={[1.9, 1.9, 1]}>
              <spriteMaterial ref={(m) => { halos.current[i] = m; }} map={glow} color={colors[i]} transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} fog={false} />
            </sprite>
          </group>
        ))}
        {/* the ornament C sits on the green lens */}
        <mesh ref={cMesh} position={[0, LENS_Y[2], 0.36]} visible={false}>
          <planeGeometry args={[0.92, 0.92]} />
          <meshBasicMaterial ref={cMat} map={cTex} transparent opacity={0} toneMapped={false} depthWrite={false} />
        </mesh>
        <pointLight ref={lamp} position={[0, 0, 1.6]} intensity={0} distance={16} decay={2} />
      </group>
    </group>
  );
}

// ---------------------------------------------------------------- camera
const CAM_P = [[0, 158, 330], [-6, 128, 300], [0, 88, 236], [3, 50, 150], [4.5, 22, 70], [4.5, 9.5, 28], [4.5, 6.7, 10]].map((a) => new V(...a));
const CAM_L = [[0, 172, 40], [0, 126, 80], [0, 0, 150], [0, 0, 60], [4, 5, 0], [4.5, 6.5, -8], [4.5, 6.4, -8]].map((a) => new V(...a));

function World({ fixedT, play, onFlash, onEnd, onTime, snow }: { fixedT: number | null; play: boolean; onFlash: (v: number) => void; onEnd: () => void; onTime?: (t: number) => void; snow: number }) {
  const U = useMemo<Uniforms>(() => ({ uTime: { value: 0 }, uPx: { value: 800 }, uCam: { value: new V() } }), []);
  const list = useMemo(() => makeBuildings(), []);
  const posCurve = useMemo(() => new THREE.CatmullRomCurve3(CAM_P, false, "centripetal"), []);
  const lookCurve = useMemo(() => new THREE.CatmullRomCurve3(CAM_L, false, "centripetal"), []);
  const t = useRef(0), frames = useRef(0), ended = useRef(false);
  const tmpP = useMemo(() => new V(), []), tmpL = useMemo(() => new V(), []);

  useFrame((state, dt) => {
    const cam = state.camera as THREE.PerspectiveCamera;
    frames.current++;
    if (fixedT == null) { if (play && frames.current > 3) t.current += Math.min(dt, 0.1); } else t.current = fixedT;
    const T = t.current;
    const aspect = state.size.width / state.size.height;

    const k = clamp01((T - T_DESC0) / (T_DESC1 - T_DESC0));
    const u = easeInOutSine(k);
    posCurve.getPoint(u * 0.9999, tmpP);
    lookCurve.getPoint(u * 0.9999, tmpL);
    if (k >= 1) {
      // slow push-in on the traffic light, ending on the green lens
      const dist = Math.max(2.7, 1.1 / (0.62 * aspect));
      const p = easeInOutCubic(clamp01((T - T_DESC1) / (T_PUSH1 - T_DESC1)));
      tmpP.set(4.5, 6.7 + (5.72 - 6.7) * p, 10 + (LIGHT.z + dist - 10) * p);
      tmpL.set(4.5, 6.4 + (LIGHT.y + LENS_Y[2] - 6.4) * p, -8);
      cam.fov = 40 - 6 * p;
    } else cam.fov = 40;
    // a little handheld drift while flying
    const sway = (1 - ss(0.85, 1, k)) * ss(0, 0.1, k);
    tmpP.x += Math.sin(T * 0.7) * 0.5 * sway;
    tmpP.y += Math.sin(T * 0.9) * 0.15 * sway;
    cam.position.copy(tmpP);
    cam.lookAt(tmpL);
    cam.updateProjectionMatrix();

    U.uTime.value = T;
    U.uCam.value.copy(cam.position);
    U.uPx.value = (state.size.height * state.viewport.dpr) / (2 * Math.tan((cam.fov * Math.PI) / 360));

    onFlash(ss(T_FLASH0, INTRO_LEN - 0.35, T));
    onTime?.(T);
    if (T >= INTRO_LEN && !ended.current) { ended.current = true; onEnd(); }
  });

  return (
    <>
      <color attach="background" args={[FOG_COLOR]} />
      <fogExp2 attach="fog" args={[FOG_COLOR, FOG_D]} />
      <hemisphereLight args={["#4a66b8", "#1c2347", 1.05]} />
      <directionalLight position={[60, 70, -150]} intensity={0.9} color="#8aa5ff" />
      <Sky U={U} />
      <Stars U={U} />
      <Clouds />
      <Buildings U={U} list={list} />
      <Lights U={U} list={list} />
      <Street U={U} list={list} />
      <TrafficLight U={U} />
      <Snow U={U} count={snow} />
    </>
  );
}

export default function IntroWorld({ fixedT, play = true, onFlash, onEnd, onTime }: { fixedT: number | null; play?: boolean; onFlash: (v: number) => void; onEnd: () => void; onTime?: (t: number) => void }) {
  const snow = typeof window !== "undefined" && window.innerWidth < 700 ? 1400 : 2600;
  return (
    <Canvas
      flat
      dpr={[1, 1.75]}
      camera={{ fov: 40, near: 0.1, far: 1500, position: [0, 158, 330] }}
      gl={{ antialias: true, powerPreference: "high-performance" }}
      style={{ position: "absolute", inset: 0 }}
    >
      <World fixedT={fixedT} play={play} onFlash={onFlash} onEnd={onEnd} onTime={onTime} snow={snow} />
    </Canvas>
  );
}
