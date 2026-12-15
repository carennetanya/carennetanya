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
