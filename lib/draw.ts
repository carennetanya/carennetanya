import * as THREE from "three";

export type G = CanvasRenderingContext2D;

/** Paint onto an offscreen canvas and wrap it as a three.js texture. */
export function canvasTex(w: number, h: number, fn: (g: G, w: number, h: number) => void) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  fn(c.getContext("2d")!, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

export function rr(g: G, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

export function polaroid(g: G, x: number, y: number, r: number, c: string) {
  g.save();
  g.translate(x, y);
  g.rotate(r);
  g.fillStyle = "#fff";
  g.shadowColor = "rgba(0,0,0,.25)";
  g.shadowBlur = 8;
  g.fillRect(-40, -48, 80, 96);
  g.shadowBlur = 0;
  g.fillStyle = c;
  g.fillRect(-32, -40, 64, 56);
  g.restore();
}

export function star(g: G, x: number, y: number, R: number, c: string) {
  g.save();
  g.translate(x, y);
  g.fillStyle = c;
  g.strokeStyle = "#14182b";
  g.lineWidth = 3;
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    const r = i % 2 ? R * 0.45 : R;
    g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  g.closePath();
  g.fill();
  g.stroke();
  g.restore();
}

export function dot(g: G, x: number, y: number, r: number, c: string) {
  g.fillStyle = c;
  g.beginPath();
  g.arc(x, y, r, 0, 7);
  g.fill();
}

/** Locker door / front: pale blue panel, vents, handle, then optional stickers. */
export function lockerFace(g: G, w: number, h: number, stickers?: (g: G, w: number, h: number) => void) {
  g.fillStyle = "#c8dcf1";
  g.fillRect(0, 0, w, h);
  g.strokeStyle = "#a5c1df";
  g.lineWidth = 6;
  rr(g, 22, 22, w - 44, h - 44, 10);
  g.stroke();
  g.fillStyle = "#8fb0d3";
  for (let i = 0; i < 4; i++) {
    rr(g, 110, 90 + i * 30, 220, 12, 6);
    g.fill();
  }
  g.fillStyle = "#7e9fc6";
  rr(g, w - 84, 520, 28, 120, 12);
  g.fill();
  stickers?.(g, w, h);
}

export const stickersA = (g: G) => {
  polaroid(g, 150, 330, -0.1, "#f6c9d0");
  dot(g, 90, 470, 22, "#ffd86b");
  star(g, 320, 420, 34, "#c6f432");
};
export const stickersB = (g: G) => {
  polaroid(g, 260, 760, 0.09, "#ffe3a8");
  dot(g, 120, 700, 20, "#e8504a");
};
export const stickersC = (g: G) => {
  polaroid(g, 140, 700, 0.07, "#cfe7f7");
  dot(g, 300, 380, 18, "#27b5c9");
  star(g, 120, 440, 26, "#ffd86b");
};
export const stickersDoor = (g: G) => {
  polaroid(g, 130, 340, -0.08, "#f6c9d0");
  polaroid(g, 300, 410, 0.1, "#cfe7f7");
  polaroid(g, 150, 640, 0.05, "#e9dca8");
  polaroid(g, 310, 760, -0.07, "#d8c6ea");
  star(g, 120, 480, 36, "#c6f432");
  star(g, 330, 590, 26, "#ffd86b");
  dot(g, 230, 540, 22, "#e8504a");
  dot(g, 90, 800, 18, "#1f3fe0");
  dot(g, 230, 900, 26, "#27b5c9");
  g.fillStyle = "#1f3fe0";
  rr(g, 70, 880, 70, 70, 14);
  g.fill();
  g.fillStyle = "#f2c14e";
  rr(g, 280, 920, 90, 50, 10);
  g.fill();
};

export function paintIdCard(g: G, w: number, h: number) {
  g.fillStyle = "#fbfaf6";
  g.fillRect(0, 0, w, h);
  g.strokeStyle = "#14182b";
  g.lineWidth = 8;
  rr(g, 8, 8, w - 16, h - 16, 26);
  g.stroke();
  g.fillStyle = "#14182b";
  rr(g, w / 2 - 40, 26, 80, 14, 7);
  g.fill();
  g.fillStyle = "#e7f3f6";
  g.fillRect(40, 70, 170, 200);
  g.strokeRect(40, 70, 170, 200);
  g.fillStyle = "#1f3fe0";
  g.beginPath();
  g.ellipse(125, 280, 80, 60, 0, Math.PI, 0);
  g.fill();
  dot(g, 125, 160, 44, "#f1c9a5");
  g.fillStyle = "#3b2218";
  g.beginPath();
  g.arc(125, 150, 46, Math.PI, 0);
  g.fill();
  dot(g, 108, 168, 5, "#14182b");
  dot(g, 142, 168, 5, "#14182b");
  g.fillStyle = "#14182b";
  g.font = "700 20px 'Space Mono',monospace";
  g.fillText("BASIC", 236, 100);
  g.fillText("INFORMATION", 236, 126);
  g.font = "52px 'Rozha One',Georgia,serif";
  g.fillText("ALEX", 236, 190);
  g.fillText("RIVERA", 236, 244);
  g.fillStyle = "#8b93a7";
  for (let i = 0; i < 4; i++) g.fillRect(40, 330 + i * 46, i % 2 ? 300 : 390, 14);
  g.fillStyle = "#14182b";
  for (let x = 40; x < 456; x += 9) g.fillRect(x, 560, 2 + (x % 3) * 2, 56);
}

export function paintSkillsCard(g: G, w: number, h: number) {
  g.fillStyle = "#c6f432";
  g.fillRect(0, 0, w, h);
  g.strokeStyle = "#14182b";
  g.lineWidth = 10;
  g.strokeRect(5, 5, w - 10, h - 10);
  g.fillStyle = "#14182b";
  g.font = "88px 'Rozha One',Georgia,serif";
  g.textAlign = "center";
  g.fillText("SKILLS", w / 2, 190);
}

export function paintPaper(g: G, w: number, h: number) {
  g.fillStyle = "#fff";
  g.fillRect(0, 0, w, h);
  g.fillStyle = "#8b93a7";
  for (let i = 0; i < 6; i++) g.fillRect(24, 40 + i * 30, w - 48 - (i % 3) * 50, 6);
  g.fillStyle = "#14182b";
  g.font = "700 24px 'Space Mono',monospace";
  g.fillText("Dear friend,", 24, h - 90);
}

export function paintFolder(g: G, w: number, h: number, bg: string, fg: string, text: string, size: number) {
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);
  g.fillStyle = fg;
  g.font = `${size}px 'Rozha One',Georgia,serif`;
  g.textBaseline = "top";
  text.split("|").forEach((p, i) => g.fillText(p, 28, h * 0.38 + i * size * 0.95));
  if (bg === "#c6f432" || bg === "#1f3fe0") {
    g.strokeStyle = "#14182b";
    g.lineWidth = 8;
    g.strokeRect(4, 4, w - 8, h - 8);
  }
}

/* ---------------- bedroom textures ---------------- */
const seeded = (seed: number) => () => (seed = (seed * 9301 + 49297) % 233280) / 233280;

export function tile(t: THREE.Texture, rx: number, ry: number) {
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  return t;
}

/** Light wooden planks running front to back; one tile covers 4 x 4 units. */
export function paintWood(g: G, w: number, h: number) {
  const rnd = seeded(11);
  const planks = 8, pw = w / planks;
  for (let i = 0; i < planks; i++) {
    const l = 62 + rnd() * 8, s = 42 + rnd() * 10;
    g.fillStyle = `hsl(31,${s}%,${l}%)`;
    g.fillRect(i * pw, 0, pw, h);
    g.fillStyle = "rgba(120,80,40,.10)";
    for (let k = 0; k < 6; k++) g.fillRect(i * pw + rnd() * pw, 0, 1 + rnd() * 2, h);
    g.fillStyle = "rgba(90,58,30,.35)";
    g.fillRect(i * pw, 0, 2, h);
    const cut = rnd() * h;
    g.fillRect(i * pw, cut, pw, 2);
  }
}

/** Soft blush wallpaper with fine stripes and tiny dots. */
export function paintWallpaper(g: G, w: number, h: number) {
  g.fillStyle = "#f7e9ec";
  g.fillRect(0, 0, w, h);
  g.fillStyle = "#f0dbe2";
  for (let x = 0; x < w; x += 64) g.fillRect(x + 24, 0, 14, h);
  g.fillStyle = "#ffffff";
  for (let y = 16; y < h; y += 64) for (let x = 0; x < w; x += 64) {
    g.beginPath();
    g.arc(x + 12, y, 3, 0, 7);
    g.fill();
  }
}

/** Round rug: concentric rings in the portfolio's colours. */
export function paintRug(g: G, w: number, h: number) {
  const rings: [number, string][] = [[0.5, "#27b5c9"], [0.44, "#fbf4e6"], [0.4, "#c6f432"], [0.31, "#fbf4e6"], [0.27, "#1f3fe0"], [0.15, "#f2c14e"], [0.09, "#fbf4e6"]];
  g.fillStyle = "#27b5c9";
  g.fillRect(0, 0, w, h);
  rings.forEach(([r, c]) => {
    g.fillStyle = c;
    g.beginPath();
    g.arc(w / 2, h / 2, r * w, 0, 7);
    g.fill();
  });
  g.strokeStyle = "rgba(20,24,43,.12)";
  g.lineWidth = 3;
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * Math.PI * 2;
    g.beginPath();
    g.moveTo(w / 2 + Math.cos(a) * w * 0.47, h / 2 + Math.sin(a) * h * 0.47);
    g.lineTo(w / 2 + Math.cos(a) * w * 0.5, h / 2 + Math.sin(a) * h * 0.5);
    g.stroke();
  }
}

/** Blue check quilt with stitched squares. */
export function paintQuilt(g: G, w: number, h: number) {
  const n = 8, cw = w / n, ch = h / n;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    g.fillStyle = (x + y) % 2 ? "#d3e4f7" : "#f4f8fd";
    g.fillRect(x * cw, y * ch, cw, ch);
    g.strokeStyle = "rgba(31,63,224,.28)";
    g.setLineDash([6, 6]);
    g.lineWidth = 2;
    g.strokeRect(x * cw + 6, y * ch + 6, cw - 12, ch - 12);
  }
  g.setLineDash([]);
}

/** Wall art: bold flat shapes, no text. */
export function paintPoster(g: G, w: number, h: number, variant: number) {
  const palettes = [["#c6f432", "#1f3fe0", "#14182b"], ["#1f3fe0", "#c6f432", "#f7f3ea"], ["#f7e6c8", "#d9281f", "#14182b"]];
  const [bg, a, b] = palettes[variant % 3];
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);
  g.fillStyle = a;
  if (variant % 3 === 0) { g.beginPath(); g.arc(w / 2, h * 0.42, w * 0.3, 0, 7); g.fill(); g.fillStyle = b; g.fillRect(w * 0.2, h * 0.78, w * 0.6, h * 0.06); }
  else if (variant % 3 === 1) { g.beginPath(); g.arc(w / 2, h * 0.7, w * 0.34, Math.PI, 0); g.fill(); g.fillStyle = b; for (let i = 0; i < 5; i++) g.fillRect(w * 0.14, h * (0.18 + i * 0.05), w * 0.72, h * 0.016); }
  else { g.beginPath(); g.moveTo(w * 0.2, h * 0.8); g.lineTo(w * 0.2, h * 0.4); g.arc(w * 0.5, h * 0.4, w * 0.3, Math.PI, 0); g.lineTo(w * 0.8, h * 0.8); g.closePath(); g.fill(); g.fillStyle = b; g.beginPath(); g.arc(w * 0.5, h * 0.58, w * 0.08, 0, 7); g.fill(); }
  g.strokeStyle = "#14182b";
  g.lineWidth = 6;
  g.strokeRect(3, 3, w - 6, h - 6);
}

export function paintSky(g: G, w: number, h: number) {
  const gr = g.createLinearGradient(0, 0, 0, h);
  gr.addColorStop(0, "#9fd3ff");
  gr.addColorStop(1, "#e9f6ff");
  g.fillStyle = gr;
  g.fillRect(0, 0, w, h);
  g.fillStyle = "rgba(255,255,255,.9)";
  const blob = (x: number, y: number, s: number) => { [[0, 0, 1], [0.9, 0.2, 0.8], [-0.9, 0.25, 0.75], [0.3, -0.3, 0.7]].forEach(([dx, dy, k]) => { g.beginPath(); g.arc(x + dx * s, y + dy * s, s * k * 0.6, 0, 7); g.fill(); }); };
  blob(w * 0.3, h * 0.35, w * 0.12);
  blob(w * 0.72, h * 0.6, w * 0.1);
}
