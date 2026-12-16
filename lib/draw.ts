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

function passBase(g: G, w: number, h: number) {
  const gr = g.createLinearGradient(0, 0, w, h);
  gr.addColorStop(0, "#fff7c6"); gr.addColorStop(0.48, "#ffeacf"); gr.addColorStop(1, "#ffd1e2");
  g.fillStyle = "#ee3b80"; rr(g, 0, 0, w, h, 26); g.fill();
  g.fillStyle = gr; rr(g, 8, 8, w - 16, h - 16, 20); g.fill();
  g.save(); rr(g, 8, 8, w - 16, h - 16, 20); g.clip();
  g.font = "italic 190px 'Rozha One',Georgia,serif"; g.fillStyle = "rgba(255,111,166,.2)"; g.textAlign = "left";
  g.fillText("CAREN", -10, h + 20);
  g.restore();
  g.strokeStyle = "rgba(238,59,128,.55)"; g.lineWidth = 2; g.setLineDash([9, 7]);
  rr(g, 18, 18, w - 36, h - 36, 14); g.stroke(); g.setLineDash([]);
  g.fillStyle = "#cfe83a"; g.textAlign = "center"; g.textBaseline = "middle";
  for (const [x, y, z] of [[0.04, 0.08, 30], [0.93, 0.07, 34], [0.47, 0.04, 20], [0.96, 0.55, 26], [0.04, 0.68, 24], [0.62, 0.9, 22]] as number[][]) {
    g.font = `${z}px sans-serif`; g.fillText("✦", x * w, y * h);
  }
  g.textBaseline = "alphabetic";
}

/** Front of the Y2K studio-style student pass (landscape). */
export function paintIdCard(g: G, w: number, h: number, photo?: HTMLImageElement | null) {
  const u = w / 100;
  passBase(g, w, h);
  // photo
  g.save(); g.translate(4.5 * u + 12 * u, 4.5 * u + 15 * u); g.rotate(-0.035);
  g.fillStyle = "#fff"; g.shadowColor = "rgba(0,0,0,.25)"; g.shadowBlur = 10;
  g.fillRect(-12 * u, -15 * u, 24 * u, 30 * u); g.shadowBlur = 0;
  g.fillStyle = "#e7f3f6"; g.fillRect(-11.1 * u, -14.1 * u, 22.2 * u, 28.2 * u);
  if (photo && photo.width) {
    const fw = 22.2 * u, fh = 28.2 * u, k = Math.max(fw / photo.width, fh / photo.height);
    const sw = fw / k, sh = fh / k;
    g.beginPath(); g.rect(-11.1 * u, -14.1 * u, fw, fh); g.clip();
    g.drawImage(photo, (photo.width - sw) / 2, (photo.height - sh) * 0.25, sw, sh, -11.1 * u, -14.1 * u, fw, fh);
  }
  g.restore();
  // tag
  g.save(); g.translate(3.5 * u, 33 * u); g.rotate(-0.05);
  g.fillStyle = "#16111a"; g.fillRect(0.5 * u, 0.5 * u, 20 * u, 4.8 * u);
  g.fillStyle = "#ff6a2b"; g.fillRect(0, 0, 20 * u, 4.8 * u);
  g.fillStyle = "#16111a"; g.textAlign = "left"; g.font = `${3.1 * u}px 'Rozha One',Georgia,serif`;
  g.fillText("BUILD + CODE", 1.4 * u, 3.5 * u);
  g.restore();
  // title
  g.fillStyle = "#16111a"; g.textAlign = "left";
  g.font = `${9.4 * u}px Anton,Impact,sans-serif`; g.fillText("STUDENT ID", 33 * u, 12.6 * u);
  g.font = `italic ${6.2 * u}px 'Rozha One',Georgia,serif`; g.fillText("PASS", 33 * u + 37 * u, 12.6 * u);
  g.fillStyle = "#f0397f"; g.textAlign = "right"; g.font = `700 ${3.4 * u}px 'Space Mono',monospace`;
  g.fillText("#NCH26", 96 * u, 8 * u);
  // stamp
  g.save(); g.translate(86 * u, 26 * u); g.rotate(0.24); g.globalAlpha = 0.85;
  g.strokeStyle = "#3c4ea8"; g.lineWidth = 2.5; g.beginPath(); g.arc(0, 0, 7.3 * u, 0, 7); g.stroke();
  g.lineWidth = 1.2; g.beginPath(); g.arc(0, 0, 5 * u, 0, 7); g.stroke();
  g.fillStyle = "#3c4ea8"; g.textAlign = "center"; g.font = `700 ${1.6 * u}px 'Space Mono',monospace`;
  const t = "MADE IN SURABAYA · APPROVED ·";
  for (let i = 0; i < t.length; i++) { g.save(); g.rotate((i / t.length) * Math.PI * 2 - Math.PI / 2); g.fillText(t[i], 0, -6.2 * u); g.restore(); }
  g.font = `700 ${4 * u}px sans-serif`; g.fillText("✓", 0, 1.4 * u);
  g.restore();
  // info grid
  const gx = 33 * u, gy = 21.5 * u, gw = 62.5 * u;
  g.fillStyle = "rgba(255,255,255,.35)"; g.fillRect(gx, gy, gw, 31 * u);
  g.strokeStyle = "#16111a"; g.lineWidth = 0.35 * u;
  g.strokeRect(gx, gy, gw, 31 * u);
  const cell = (label: string, text: string, x: number, y: number, mw: number, fs = 3) => {
    g.textAlign = "left"; g.fillStyle = "#8a5a6c"; g.font = `${1.7 * u}px 'Space Mono',monospace`; g.fillText(label, x + 1.2 * u, y + 2.2 * u);
    g.fillStyle = "#16111a"; g.font = `${fs * u}px Anton,Impact,sans-serif`;
    const words = text.toUpperCase().split(" "); let ln = "", yy = y + 5.4 * u, n = 0;
    for (const wd of words) {
      const tr = ln ? ln + " " + wd : wd;
      if (g.measureText(tr).width > mw - 2.4 * u && ln) { g.fillText(ln, x + 1.2 * u, yy); yy += 3.3 * u; ln = wd; n++; } else ln = tr;
    }
    g.fillText(ln, x + 1.2 * u, yy);
  };
  cell("name", "Netanya Caren Hilary", gx, gy, gw);
  g.beginPath(); g.moveTo(gx, gy + 6 * u); g.lineTo(gx + gw, gy + 6 * u); g.stroke();
  cell("university & year", "3rd-Year Informatics Student · Widya Mandala Surabaya Catholic University (UKWMS)", gx, gy + 6 * u, gw);
  g.beginPath(); g.moveTo(gx, gy + 14 * u); g.lineTo(gx + gw, gy + 14 * u); g.moveTo(gx + gw / 2, gy + 14 * u); g.lineTo(gx + gw / 2, gy + 24.2 * u); g.stroke();
  cell("based in", "Surabaya, Indonesia", gx, gy + 14 * u, gw / 2, 2.5);
  cell("focus", "Software & Web Development, Hardware / IoT", gx + gw / 2, gy + 14 * u, gw / 2, 2.5);
  // email row inside the box
  g.beginPath(); g.moveTo(gx, gy + 24.2 * u); g.lineTo(gx + gw, gy + 24.2 * u); g.stroke();
  g.textAlign = "left"; g.fillStyle = "#8a5a6c"; g.font = `${1.7 * u}px 'Space Mono',monospace`;
  g.fillText("email", gx + 1.2 * u, gy + 26.4 * u);
  g.fillStyle = "#e0306f"; g.font = `700 ${2.3 * u}px 'Space Mono',monospace`;
  g.fillText("netanya.caren@gmail.com", gx + 1.2 * u, gy + 29.6 * u);
  // barcode
  g.fillStyle = "#16111a";
  for (let x = 0, i = 0; x < 24 * u; i++) { const bw = [0.5, 1, 0.4, 0.8][i % 4] * u; g.fillRect(4.5 * u + x, 46.5 * u, bw, 9 * u); x += bw + [0.5, 0.9, 0.3][i % 3] * u; }
}

/** Back of the pass: the short bio. */
export function paintIdBack(g: G, w: number, h: number) {
  const u = w / 100;
  passBase(g, w, h);
  g.textAlign = "center";
  g.fillStyle = "#e0306f"; g.font = `700 ${2.4 * u}px 'Space Mono',monospace`;
  g.fillText("(a little about me)", w / 2, 11 * u);
  g.fillStyle = "#16111a"; g.font = `${9 * u}px Anton,Impact,sans-serif`;
  g.fillText("HI, I'M CAREN!", w / 2, 22 * u);
  g.font = `500 ${3.1 * u}px 'DM Sans',system-ui,sans-serif`;
  const bio = "A 3rd-year Informatics undergraduate at Widya Mandala Surabaya Catholic University (UKWMS) with 2.5 years of hands-on experience in software and web development. Currently exploring hardware development & Machine Learning";
  let ln = "", y = 31 * u;
  for (const wd of bio.split(" ")) {
    const tr = ln ? ln + " " + wd : wd;
    if (g.measureText(tr).width > 64 * u && ln) { g.fillText(ln, w / 2, y); y += 4.6 * u; ln = wd; } else ln = tr;
  }
  g.fillText(ln, w / 2, y);
  g.font = `700 ${2 * u}px 'Space Mono',monospace`;
  let x = 20 * u;
  for (const c of ["software", "web", "hardware / IoT", "machine learning"]) {
    const cw = g.measureText(c).width + 3.2 * u;
    g.strokeStyle = "#e0306f"; g.lineWidth = 0.3 * u; rr(g, x, 53 * u, cw, 4 * u, 2 * u); g.stroke();
    g.fillStyle = "#e0306f"; g.fillText(c, x + cw / 2, 55.8 * u); x += cw + 1.2 * u;
  }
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

/** Equirectangular night sky: deep gradient, a warm city glow at the horizon, stars and a moon. */
export function paintNightSky(g: G, w: number, h: number) {
  const rnd = seeded(21);
  const gr = g.createLinearGradient(0, 0, 0, h * 0.5);
  gr.addColorStop(0, "#03050d");
  gr.addColorStop(0.55, "#0a1233");
  gr.addColorStop(0.85, "#2a2150");
  gr.addColorStop(1, "#7a4d5c");
  g.fillStyle = gr;
  g.fillRect(0, 0, w, h * 0.5);
  g.fillStyle = "#0a0910";
  g.fillRect(0, h * 0.5, w, h * 0.5);
  // stars, thinning out toward the glowing horizon
  for (let i = 0; i < 2600; i++) {
    const x = rnd() * w, y = Math.pow(rnd(), 0.8) * h * 0.48;
    const a = (0.25 + rnd() * 0.75) * (1 - (y / (h * 0.5)) * 0.8);
    g.fillStyle = `rgba(${220 + rnd() * 35},${225 + rnd() * 30},255,${a})`;
    const r = rnd() < 0.04 ? 2.4 : rnd() < 0.25 ? 1.5 : 0.9;
    g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }
  for (let i = 0; i < 40; i++) {
    const x = rnd() * w, y = rnd() * h * 0.36;
    g.strokeStyle = "rgba(255,255,255,.35)"; g.lineWidth = 1;
    g.beginPath(); g.moveTo(x - 7, y); g.lineTo(x + 7, y); g.moveTo(x, y - 7); g.lineTo(x, y + 7); g.stroke();
  }
  // soft streaks of cloud
  for (let i = 0; i < 14; i++) {
    const x = rnd() * w, y = h * (0.28 + rnd() * 0.18), rw = 90 + rnd() * 220;
    const cg = g.createRadialGradient(x, y, 0, x, y, rw);
    cg.addColorStop(0, "rgba(70,60,110,.20)"); cg.addColorStop(1, "rgba(70,60,110,0)");
    g.save(); g.translate(x, y); g.scale(1, 0.16); g.translate(-x, -y);
    g.fillStyle = cg; g.beginPath(); g.arc(x, y, rw, 0, 7); g.fill(); g.restore();
  }
  // the moon, high in the direction the camera first looks
  const mx = w * 0.205, my = h * 0.2;
  const halo = g.createRadialGradient(mx, my, 0, mx, my, 150);
  halo.addColorStop(0, "rgba(255,246,214,.55)"); halo.addColorStop(0.25, "rgba(200,215,255,.18)"); halo.addColorStop(1, "rgba(120,150,255,0)");
  g.fillStyle = halo; g.beginPath(); g.arc(mx, my, 150, 0, 7); g.fill();
  g.fillStyle = "#f6f1dc"; g.beginPath(); g.arc(mx, my, 30, 0, 7); g.fill();
  g.fillStyle = "rgba(170,165,140,.35)";
  for (const [dx, dy, r] of [[-9, -6, 7], [8, 5, 9], [-4, 12, 5], [12, -10, 4]]) { g.beginPath(); g.arc(mx + dx, my + dy, r, 0, 7); g.fill(); }
}

/** Equirectangular daytime sky: blue gradient, soft clouds and a sun where the moon sits at night. */
export function paintDaySky(g: G, w: number, h: number) {
  const rnd = seeded(33);
  const gr = g.createLinearGradient(0, 0, 0, h * 0.5);
  gr.addColorStop(0, "#3f8fe0");
  gr.addColorStop(0.6, "#8cc6f5");
  gr.addColorStop(1, "#dcefff");
  g.fillStyle = gr;
  g.fillRect(0, 0, w, h * 0.5);
  g.fillStyle = "#cfd8e2";
  g.fillRect(0, h * 0.5, w, h * 0.5);
  for (let i = 0; i < 46; i++) {
    const x = rnd() * w, y = h * (0.1 + rnd() * 0.36), k = 30 + rnd() * 70;
    g.fillStyle = `rgba(255,255,255,${0.55 + rnd() * 0.4})`;
    for (const [dx, dy, r] of [[0, 0, 1], [0.9, 0.15, 0.8], [-0.9, 0.2, 0.75], [0.3, -0.3, 0.7]]) {
      g.beginPath(); g.ellipse(x + dx * k, y + dy * k * 0.5, k * r * 0.9, k * r * 0.4, 0, 0, 7); g.fill();
    }
  }
  const mx = w * 0.205, my = h * 0.2;
  const halo = g.createRadialGradient(mx, my, 0, mx, my, 220);
  halo.addColorStop(0, "rgba(255,250,225,.95)"); halo.addColorStop(0.2, "rgba(255,240,190,.4)"); halo.addColorStop(1, "rgba(255,240,190,0)");
  g.fillStyle = halo; g.beginPath(); g.arc(mx, my, 220, 0, 7); g.fill();
  g.fillStyle = "#fffbe6"; g.beginPath(); g.arc(mx, my, 34, 0, 7); g.fill();
}

export function paintGlow(g: G, w: number, h: number) {
  const r = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
  r.addColorStop(0, "rgba(255,244,214,1)");
  r.addColorStop(0.35, "rgba(255,210,140,.45)");
  r.addColorStop(1, "rgba(255,190,110,0)");
  g.fillStyle = r;
  g.fillRect(0, 0, w, h);
}

/**
 * The outside of the bedroom wall at night: dark red-brown brick with a row of tall windows.
 * One tile covers 16 x 8 units: a dark window at x=4 (the real one is cut out of the wall there)
 * and a warmly lit neighbour at x=12.
 */
export function paintBrickNight(g: G, w: number, h: number) {
  const rnd = seeded(5);
  const u = w / 16; // pixels per unit
  g.fillStyle = "#2b1511";
  g.fillRect(0, 0, w, h);
  const bh = u * 0.24, bw = u * 0.62;
  for (let y = 0, row = 0; y < h; y += bh, row++) {
    for (let x = -(row % 2 ? bw / 2 : 0); x < w; x += bw) {
      const v = rnd();
      g.fillStyle = v < 0.25 ? "#4f261d" : v < 0.5 ? "#5d2d22" : v < 0.75 ? "#47211a" : "#673428";
      g.fillRect(x + 1, y + 1, bw - 2, bh - 2);
    }
  }
  // weathering streaks and a cool moonlit wash
  for (let i = 0; i < 70; i++) {
    g.fillStyle = `rgba(10,6,8,${0.05 + rnd() * 0.1})`;
    g.fillRect(rnd() * w, rnd() * h * 0.4, 2 + rnd() * 5, h * (0.2 + rnd() * 0.5));
  }
  const wash = g.createLinearGradient(0, 0, 0, h);
  wash.addColorStop(0, "rgba(80,100,170,.16)"); wash.addColorStop(1, "rgba(20,20,40,.1)");
  g.fillStyle = wash; g.fillRect(0, 0, w, h);

  const win = (cx: number, lit: boolean) => {
    const px = cx * u, py = h / 2;
    const fw = 3.3 * u, fh = 4.0 * u;
    g.fillStyle = "#3a3733"; g.fillRect(px - fw / 2 - 5, py - fh / 2 - 12, fw + 10, 12);          // lintel
    g.fillStyle = "#4a4640"; g.fillRect(px - fw / 2 - 8, py + fh / 2, fw + 16, 12);               // sill
    g.fillStyle = "#cfc8bb"; g.fillRect(px - fw / 2, py - fh / 2, fw, fh);                        // frame
    const iw = 2.9 * u, ih = 3.6 * u;
    const gr = g.createLinearGradient(px - iw / 2, py - ih / 2, px + iw / 2, py + ih / 2);
    if (lit) { gr.addColorStop(0, "#ffcf7d"); gr.addColorStop(1, "#e89b4d"); } else { gr.addColorStop(0, "#1c2740"); gr.addColorStop(1, "#0b101c"); }
    g.fillStyle = gr; g.fillRect(px - iw / 2, py - ih / 2, iw, ih);
    if (lit) { g.fillStyle = "rgba(140,50,50,.55)"; g.fillRect(px - iw / 2, py - ih / 2, iw * 0.3, ih); g.fillRect(px + iw / 2 - iw * 0.3, py - ih / 2, iw * 0.3, ih); }
    g.fillStyle = "#cfc8bb"; g.fillRect(px - 3, py - ih / 2, 6, ih); g.fillRect(px - iw / 2, py - 3 - ih * 0.05, iw, 6);
  };
  win(4, false);
  win(12, true);
}

/** A grid of 4 x 4 windows, some lit, for the surrounding city buildings (one tile = 4 x 4 windows). */
export function paintCityWindows(g: G, w: number, h: number, variant: number) {
  const rnd = seeded(40 + variant * 17);
  const base = ["#161a26", "#1d1b2b", "#12151f", "#201d2a"][variant % 4];
  const lit = [0.32, 0.5, 0.22, 0.42][variant % 4];
  g.fillStyle = base;
  g.fillRect(0, 0, w, h);
  const cw = w / 4, ch = h / 4;
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
    const x = c * cw + cw * 0.2, y = r * ch + ch * 0.18, ww = cw * 0.6, hh = ch * 0.56;
    const on = rnd() < lit;
    if (on) {
      const k = rnd();
      g.fillStyle = k < 0.7 ? "#ffd27a" : k < 0.9 ? "#ffe9b8" : "#a9d4ff";
      g.fillRect(x, y, ww, hh);
      g.fillStyle = "rgba(255,255,255,.18)"; g.fillRect(x, y, ww, hh * 0.3);
    } else {
      g.fillStyle = "#222c42"; g.fillRect(x, y, ww, hh);
      g.fillStyle = "rgba(120,150,210,.12)"; g.fillRect(x, y, ww * 0.5, hh);
    }
    g.fillStyle = "rgba(0,0,0,.35)"; g.fillRect(x, y + hh, ww, 3);
  }
  g.fillStyle = "rgba(255,255,255,.04)";
  for (let i = 0; i < 4; i++) g.fillRect(i * cw, 0, 2, h);
}

/* ---------------- wardrobe textures ---------------- */
export const WOOD = "#7a4a2b";
export const WOOD_DARK = "#3b2416";
export const WOOD_TRIM = "#63391f";
export const OAK = "#c9a070";
export const GOLD = "#d4a64a";

function woodBase(g: G, w: number, h: number, seed: number) {
  const gr = g.createLinearGradient(0, 0, w, h);
  gr.addColorStop(0, "#8a5632");
  gr.addColorStop(1, "#6f4228");
  g.fillStyle = gr;
  g.fillRect(0, 0, w, h);
  const rnd = seeded(seed);
  for (let i = 0; i < 150; i++) {
    const x = rnd() * w;
    g.strokeStyle = rnd() < 0.5 ? `rgba(40,22,10,${0.05 + rnd() * 0.08})` : `rgba(190,130,75,${0.05 + rnd() * 0.07})`;
    g.lineWidth = 1 + rnd() * 2;
    g.beginPath();
    g.moveTo(x, 0);
    g.bezierCurveTo(x + (rnd() - 0.5) * 20, h * 0.3, x + (rnd() - 0.5) * 20, h * 0.7, x + (rnd() - 0.5) * 12, h);
    g.stroke();
  }
}

function raisedPanel(g: G, x: number, y: number, pw: number, ph: number) {
  g.fillStyle = "rgba(25,12,5,.5)";
  g.fillRect(x - 5, y - 5, pw + 10, ph + 10);
  const gr = g.createLinearGradient(x, y, x + pw, y + ph);
  gr.addColorStop(0, "#935d38");
  gr.addColorStop(1, "#7a4a2b");
  g.fillStyle = gr;
  g.fillRect(x, y, pw, ph);
  g.strokeStyle = "rgba(255,225,180,.35)";
  g.lineWidth = 4;
  g.beginPath(); g.moveTo(x, y + ph); g.lineTo(x, y); g.lineTo(x + pw, y); g.stroke();
  g.strokeStyle = "rgba(25,12,5,.45)";
  g.beginPath(); g.moveTo(x + pw, y); g.lineTo(x + pw, y + ph); g.lineTo(x, y + ph); g.stroke();
  g.strokeStyle = GOLD;
  g.lineWidth = 3;
  g.globalAlpha = 0.85;
  g.strokeRect(x + 20, y + 20, pw - 40, ph - 40);
  g.globalAlpha = 1;
}

function plinth(g: G, w: number, h: number) {
  const ph = h * 0.075;
  g.fillStyle = "#4a2b18";
  g.fillRect(0, h - ph, w, ph);
  g.fillStyle = GOLD;
  g.fillRect(0, h - ph, w, 4);
  g.strokeStyle = "rgba(255,225,180,.25)";
  g.lineWidth = 6;
  g.strokeRect(3, 3, w - 6, h - ph - 6);
  return ph;
}

function knob(g: G, cx: number, cy: number) {
  g.fillStyle = "rgba(20,10,4,.4)";
  g.beginPath(); g.ellipse(cx + 4, cy + 6, 26, 30, 0, 0, 7); g.fill();
  const gr = g.createRadialGradient(cx - 8, cy - 10, 2, cx, cy, 28);
  gr.addColorStop(0, "#fff0b8");
  gr.addColorStop(0.5, GOLD);
  gr.addColorStop(1, "#8f6a1f");
  g.fillStyle = gr;
  g.beginPath(); g.arc(cx, cy, 24, 0, 7); g.fill();
  g.fillStyle = "rgba(255,255,255,.7)";
  g.beginPath(); g.arc(cx - 8, cy - 9, 6, 0, 7); g.fill();
}

/** A tall walnut door: two raised panels with gold inlay, a brass knob, and a plinth band at the foot. */
export function paintWardrobeDoor(g: G, w: number, h: number, knobSide: "left" | "right") {
  woodBase(g, w, h, 5);
  const ph = plinth(g, w, h);
  const split = h * 0.6;
  raisedPanel(g, 64, 64, w - 128, split - 64 - 24);
  raisedPanel(g, 64, split + 24, w - 128, h - ph - split - 24 - 64);
  knob(g, knobSide === "right" ? w - 46 : 46, h * 0.5);
}

/** Inner face of the opening door: walnut frame around an arched, gold-framed mirror. */
export function paintWardrobeMirror(g: G, w: number, h: number) {
  woodBase(g, w, h, 9);
  const ph = plinth(g, w, h);
  const x0 = 62, x1 = w - 62, yb = h - ph - 62, ya = 70, r = (x1 - x0) / 2;
  g.fillStyle = "rgba(25,12,5,.5)";
  g.beginPath(); g.moveTo(x0 - 8, yb + 8); g.lineTo(x0 - 8, ya + r); g.arc(w / 2, ya + r, r + 8, Math.PI, 0); g.lineTo(x1 + 8, yb + 8); g.closePath(); g.fill();
  const path = () => { g.beginPath(); g.moveTo(x0, yb); g.lineTo(x0, ya + r); g.arc(w / 2, ya + r, r, Math.PI, 0); g.lineTo(x1, yb); g.closePath(); };
  const gr = g.createLinearGradient(x0, ya, x1, yb);
  gr.addColorStop(0, "#eef4f7");
  gr.addColorStop(0.5, "#c3d2db");
  gr.addColorStop(1, "#a9bbc7");
  path(); g.fillStyle = gr; g.fill();
  g.save(); path(); g.clip();
  g.fillStyle = "rgba(255,255,255,.55)";
  g.beginPath(); g.moveTo(x0 + 40, yb); g.lineTo(x0 + 120, yb); g.lineTo(x0 + 260, ya); g.lineTo(x0 + 180, ya); g.closePath(); g.fill();
  g.fillStyle = "rgba(255,255,255,.3)";
  g.beginPath(); g.moveTo(x0 + 150, yb); g.lineTo(x0 + 190, yb); g.lineTo(x0 + 310, ya); g.lineTo(x0 + 270, ya); g.closePath(); g.fill();
  g.restore();
  path(); g.strokeStyle = GOLD; g.lineWidth = 9; g.stroke();
}

/* ---------------- wardrobe contents ---------------- */

/** Folded cloth: soft colour with a couple of fold lines and a faint weave. */
export function paintCloth(g: G, w: number, h: number, color: string, stripe?: string) {
  g.fillStyle = color; g.fillRect(0, 0, w, h);
  if (stripe) { g.fillStyle = stripe; for (let y = 10; y < h; y += 26) g.fillRect(0, y, w, 6); }
  g.fillStyle = "rgba(0,0,0,.05)";
  for (let y = 0; y < h; y += 3) g.fillRect(0, y, w, 1);
  g.fillStyle = "rgba(255,255,255,.18)"; g.fillRect(0, h * 0.5, w, 3);
  g.fillStyle = "rgba(0,0,0,.12)"; g.fillRect(0, h * 0.5 + 3, w, 4);
}

/** Chunky knit: vertical ribs, a cable twist down the middle and a ribbed hem along the bottom. */
export function paintKnit(g: G, w: number, h: number, color: string, dark: string) {
  g.fillStyle = color; g.fillRect(0, 0, w, h);
  for (let x = 0; x < w; x += 14) { g.fillStyle = dark; g.globalAlpha = 0.28; g.fillRect(x + 8, 0, 4, h); g.globalAlpha = 1; }
  g.strokeStyle = dark; g.globalAlpha = 0.55; g.lineWidth = 5;
  for (const cx of [w * 0.3, w * 0.5, w * 0.7]) {
    g.beginPath();
    for (let y = 0; y < h * 0.8; y += 6) { const x = cx + Math.sin(y / 14) * 11; if (y === 0) g.moveTo(x, y); else g.lineTo(x, y); }
    g.stroke();
  }
  g.globalAlpha = 1;
  g.fillStyle = dark; g.globalAlpha = 0.3; g.fillRect(0, h * 0.84, w, h * 0.16); g.globalAlpha = 1;
  g.fillStyle = "rgba(255,255,255,.18)";
  for (let x = 0; x < w; x += 10) g.fillRect(x, h * 0.84, 3, h * 0.16);
}

export function paintWeave(g: G, w: number, h: number) {
  g.fillStyle = "#c8a77a"; g.fillRect(0, 0, w, h);
  const s = 16;
  for (let y = 0; y < h; y += s) for (let x = 0; x < w; x += s) {
    const even = ((x / s) + (y / s)) % 2 === 0;
    g.fillStyle = even ? "#b88f5e" : "#d7b88a";
    g.fillRect(x + 1, y + 1, s - 2, s / 2 - 1);
    g.fillStyle = even ? "#d7b88a" : "#b88f5e";
    g.fillRect(x + 1, y + s / 2 + 1, s - 2, s / 2 - 1);
  }
}

export function paintTag(g: G, w: number, h: number, text: string) {
  g.fillStyle = "#f6efe1"; g.fillRect(0, 0, w, h);
  g.strokeStyle = "#14182b"; g.lineWidth = 6; g.strokeRect(6, 6, w - 12, h - 12);
  g.fillStyle = "#14182b"; g.textAlign = "center"; g.textBaseline = "middle";
  g.font = "700 " + Math.round(h * 0.5) + "px 'Space Mono',monospace";
  g.fillText(text, w / 2, h / 2 + 2);
}

/** The top of an envelope: flap, stamp, postmark and address lines. */
export function paintEnvelope(g: G, w: number, h: number, v: number) {
  const base = ["#f7f0e1", "#fbfaf6", "#dfeaf3", "#f6dfe4", "#d9b98a"][v % 5];
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  if (v % 5 === 1) {
    for (let x = -h; x < w + h; x += 34) { g.fillStyle = x % 68 === 0 ? "#d9281f" : "#1f3fe0"; g.save(); g.beginPath(); g.rect(0, 0, w, 14); g.rect(0, h - 14, w, 14); g.clip(); g.fillRect(x, 0, 18, h); g.restore(); }
  }
  g.strokeStyle = "rgba(60,40,30,.35)"; g.lineWidth = 3;
  g.beginPath(); g.moveTo(0, 0); g.lineTo(w / 2, h * 0.58); g.lineTo(w, 0); g.stroke();
  g.strokeStyle = "rgba(60,40,30,.2)";
  g.beginPath(); g.moveTo(0, h); g.lineTo(w * 0.42, h * 0.55); g.moveTo(w, h); g.lineTo(w * 0.58, h * 0.55); g.stroke();
  // stamp + postmark
  g.fillStyle = "#fff"; g.fillRect(w - 78, 22, 54, 66);
  g.strokeStyle = ["#d9281f", "#1f3fe0", "#2f7d4f", "#b5379a", "#e0902d"][v % 5]; g.lineWidth = 4; g.setLineDash([5, 4]); g.strokeRect(w - 78, 22, 54, 66); g.setLineDash([]);
  g.fillStyle = g.strokeStyle; g.fillRect(w - 68, 34, 34, 30);
  g.strokeStyle = "rgba(20,24,43,.45)"; g.lineWidth = 3; g.beginPath(); g.arc(w - 96, 70, 24, 0, 7); g.stroke();
  g.fillStyle = "rgba(20,24,43,.45)";
  for (let i = 0; i < 3; i++) g.fillRect(w - 140, 50 + i * 12, 40, 3);
  // address lines
  g.fillStyle = "rgba(20,24,43,.55)";
  g.fillRect(w * 0.3, h * 0.62, w * 0.4, 6); g.fillRect(w * 0.3, h * 0.74, w * 0.32, 6); g.fillRect(w * 0.3, h * 0.86, w * 0.36, 6);
}