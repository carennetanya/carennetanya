/*
 * All the intro audio is synthesised here with the Web Audio API (no audio files):
 * a soft music-box ambience for the night sky, a whoosh for the descent, the traffic-light
 * beeps, ornament chimes and a shimmer for the closing flash. The Christmas Song itself is the
 * YouTube embed (components/Music.tsx); the ambience fades out as it begins.
 */

export interface Engine {
  ctx: BaseAudioContext;
  startAmbient(at?: number): void;
  stopAmbient(fade?: number): void;
  whoosh(dur: number, at?: number): void;
  red(at?: number): void;
  yellow(at?: number): void;
  green(at?: number): void;
  bauble(i: number, at?: number): void;
  finale(at?: number): void;
  shimmer(at?: number): void;
  hello(at?: number): void;
  setMuted(m: boolean): void;
}

// C major pentatonic + a few chord tones, a warm "music box" register
const N = (m: number) => 440 * Math.pow(2, (m - 69) / 12);
const SCALE = [72, 74, 76, 79, 81, 84, 86, 88].map(N);
const CHORDS = [[48, 55, 59, 64], [45, 52, 59, 64], [41, 48, 57, 64], [43, 50, 59, 65]].map((c) => c.map(N)); // Cmaj7 Am7 Fmaj7 G6

export function createEngine(ctx: BaseAudioContext, dest?: AudioNode): Engine {
  const master = ctx.createGain();
  master.gain.value = 0.9;
  master.connect(dest ?? ctx.destination);

  // a cheap reverb: decaying noise impulse
  const rv = ctx.createConvolver();
  {
    const len = Math.floor(ctx.sampleRate * 2.6), buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6);
    }
    rv.buffer = buf;
  }
  const wet = ctx.createGain(); wet.gain.value = 0.38; rv.connect(wet); wet.connect(master);
  const dry = ctx.createGain(); dry.gain.value = 1; dry.connect(master);
  const send = ctx.createGain(); send.connect(rv);

  const music = ctx.createGain(); music.gain.value = 0; music.connect(dry); music.connect(send);
  const fx = ctx.createGain(); fx.gain.value = 1; fx.connect(dry); fx.connect(send);

  const noiseBuf = (() => {
    const len = ctx.sampleRate * 2, b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return b;
  })();

  const now = (at?: number) => (at ?? ctx.currentTime);

  function env(g: GainNode, t: number, a: number, peak: number, dec: number) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec);
  }
  function bell(freq: number, t: number, vol: number, dec = 1.6, out: AudioNode = fx) {
    const g = ctx.createGain(); g.connect(out);
    env(g, t, 0.004, vol, dec);
    for (const [m, v] of [[1, 1], [2.756, 0.28], [5.4, 0.08]] as const) {
      const o = ctx.createOscillator(); o.type = "sine"; o.frequency.value = freq * m;
      const og = ctx.createGain(); og.gain.value = v; o.connect(og); og.connect(g);
      o.start(t); o.stop(t + dec + 0.1);
    }
  }
  function tone(freq: number, t: number, dur: number, vol: number, type: OscillatorType = "square", lp = 2200) {
    const o = ctx.createOscillator(); o.type = type; o.frequency.value = freq;
    const f = ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = lp;
    const g = ctx.createGain(); o.connect(f); f.connect(g); g.connect(fx);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.008);
    g.gain.setValueAtTime(vol, t + dur - 0.04);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.start(t); o.stop(t + dur + 0.05);
  }
  function click(t: number, vol = 0.22) {
    const s = ctx.createBufferSource(); s.buffer = noiseBuf;
    const f = ctx.createBiquadFilter(); f.type = "highpass"; f.frequency.value = 1800;
    const g = ctx.createGain(); s.connect(f); f.connect(g); g.connect(fx);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.04);
    s.start(t, Math.random()); s.stop(t + 0.06);
  }

  // --- ambience ---------------------------------------------------------------------------
  let amb: { stop: (fade: number) => void } | null = null;
  function startAmbient(at?: number) {
    if (amb) return;
    const t0 = now(at);
    music.gain.cancelScheduledValues(t0);
    music.gain.setValueAtTime(0.0001, t0);
    music.gain.linearRampToValueAtTime(0.9, t0 + 3);
    const nodes: (OscillatorNode | AudioBufferSourceNode)[] = [];
    // wind: low filtered noise
    const ws = ctx.createBufferSource(); ws.buffer = noiseBuf; ws.loop = true;
    const wf = ctx.createBiquadFilter(); wf.type = "bandpass"; wf.frequency.value = 380; wf.Q.value = 0.6;
    const wl = ctx.createOscillator(); wl.frequency.value = 0.09;
    const wlg = ctx.createGain(); wlg.gain.value = 140; wl.connect(wlg); wlg.connect(wf.frequency);
    const wg = ctx.createGain(); wg.gain.value = 0.05;
    ws.connect(wf); wf.connect(wg); wg.connect(music);
    ws.start(t0); wl.start(t0); nodes.push(ws, wl);
    // pad: four chords of 5s, looping, scheduled a little ahead by a timer
    let k = 0, next = t0, alive = true;
    const pad = (c: number[], t: number) => {
      const dur = 5.2;
      for (const f of c) for (const det of [-4, 4]) {
        const o = ctx.createOscillator(); o.type = "triangle"; o.frequency.value = f; o.detune.value = det;
        const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 900;
        const g = ctx.createGain(); o.connect(lp); lp.connect(g); g.connect(music);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.045, t + 1.6);
        g.gain.linearRampToValueAtTime(0.0001, t + dur);
        o.start(t); o.stop(t + dur + 0.1);
      }
    };
    const music_ = (t: number, chord: number) => {
      // sparse music-box notes over the 5s bar (a random walk on the scale, so it never feels looped)
      let i = (chord * 2 + 3) % SCALE.length;
      for (let b = 0; b < 4; b++) {
        if (Math.random() < 0.25) continue;
        i = Math.max(0, Math.min(SCALE.length - 1, i + [-2, -1, 1, 2][Math.floor(Math.random() * 4)]));
        bell(SCALE[i], t + 0.5 + b * 1.15 + Math.random() * 0.12, 0.07, 2.2, music);
      }
    };
    const timer = setInterval(() => {
      if (!alive) return;
      while (next < ctx.currentTime + 1.5) {
        pad(CHORDS[k % 4], next); music_(next, k % 4);
        next += 5; k++;
      }
    }, 400);
    // prime the first bars immediately
    while (next < t0 + 1.5) { pad(CHORDS[k % 4], next); music_(next, k % 4); next += 5; k++; }
    amb = {
      stop: (fade) => {
        alive = false; clearInterval(timer);
        const t = ctx.currentTime;
        music.gain.cancelScheduledValues(t);
        music.gain.setValueAtTime(Math.max(0.0001, music.gain.value), t);
        music.gain.exponentialRampToValueAtTime(0.0001, t + fade);
        for (const n of nodes) { try { n.stop(t + fade + 0.1); } catch { /* already stopped */ } }
        amb = null;
      },
    };
  }

  // --- effects -------------------------------------------------------------------------------
  function whoosh(dur: number, at?: number) {
    const t = now(at);
    const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
    const f = ctx.createBiquadFilter(); f.type = "bandpass"; f.Q.value = 0.9;
    f.frequency.setValueAtTime(260, t);
    f.frequency.exponentialRampToValueAtTime(1500, t + dur * 0.55);
    f.frequency.exponentialRampToValueAtTime(420, t + dur);
    const g = ctx.createGain(); s.connect(f); f.connect(g); g.connect(fx);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.16, t + dur * 0.5);
    g.gain.linearRampToValueAtTime(0.0001, t + dur);
    s.start(t); s.stop(t + dur + 0.1);
  }
  // the red lamp switching on: relay click and a low two-note "bong"
  function red(at?: number) {
    const t = now(at);
    click(t, 0.3);
    tone(196, t + 0.03, 0.42, 0.11, "square", 1100);
    tone(147, t + 0.34, 0.6, 0.11, "square", 900);
    bell(98, t + 0.03, 0.18, 1.8);
  }
  // yellow: two quick blips
  function yellow(at?: number) {
    const t = now(at);
    click(t, 0.28);
    tone(587, t + 0.02, 0.14, 0.1, "square", 2600);
    click(t + 0.2, 0.2);
    tone(587, t + 0.22, 0.14, 0.1, "square", 2600);
  }
  // green: a clean rising chime
  function green(at?: number) {
    const t = now(at);
    click(t, 0.3);
    [523, 659, 784, 1047].forEach((f, i) => { tone(f, t + 0.05 + i * 0.11, 0.2, 0.07, "triangle", 3600); bell(f * 2, t + 0.05 + i * 0.11, 0.1, 1.6); });
    bell(1047, t + 0.55, 0.16, 2.6);
  }
  const PENT = [72, 76, 79, 84, 88, 91, 96, 100].map(N);
  function bauble(i: number, at?: number) { bell(PENT[i % PENT.length], now(at), 0.17, 1.8); }
  // star and bow arriving on the C: a fuller chord with a sparkle
  function finale(at?: number) {
    const t = now(at);
    [72, 76, 79, 84].forEach((m, i) => bell(N(m + 12), t + i * 0.04, 0.16, 3.2));
  }
  // the face smiling: a soft pop and a three-note "ta-da-da"
  function hello(at?: number) {
    const t = now(at);
    click(t, 0.3);
    tone(330, t, 0.12, 0.07, "triangle", 2400);
    [523, 659, 880].forEach((f, i) => { tone(f, t + 0.1 + i * 0.12, 0.22, 0.06, "triangle", 3600); bell(f * 2, t + 0.1 + i * 0.12, 0.12, 2); });
  }
  function shimmer(at?: number) {
    const t = now(at);
    for (let i = 0; i < 14; i++) bell(N(96 + [0, 4, 7, 12, 16][i % 5]) * (1 + (i % 3) * 0.0), t + i * 0.07, 0.05, 1.4);
    const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
    const f = ctx.createBiquadFilter(); f.type = "highpass"; f.frequency.setValueAtTime(2500, t); f.frequency.exponentialRampToValueAtTime(7000, t + 1.8);
    const g = ctx.createGain(); s.connect(f); f.connect(g); g.connect(fx);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.05, t + 0.8); g.gain.linearRampToValueAtTime(0.0001, t + 2.2);
    s.start(t); s.stop(t + 2.4);
  }

  return {
    ctx, startAmbient,
    stopAmbient: (fade = 2) => amb?.stop(fade),
    whoosh, red, yellow, green, bauble, finale, shimmer, hello,
    setMuted: (m) => { master.gain.setTargetAtTime(m ? 0 : 0.9, ctx.currentTime, 0.05); },
  };
}

// ---- live engine, created on the first user gesture ---------------------------------------
export const SOUND_EVT = "caren-sound";
let live: Engine | null = null;
let muted = false;
let wantAmb = false;

const notify = () => { if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent(SOUND_EVT, { detail: { running: soundRunning(), muted } })); };
export function soundRunning(): boolean { return !!live && live.ctx.state === "running"; }
export function sfx(): Engine | null { return soundRunning() ? live : null; }
export function isMuted() { return muted; }

/** Starts (or resumes) the audio context. Browsers only allow it after a click, tap or key press, so
 *  this is tried on load and again on the first gesture. */
export function unlockSound(): void {
  if (typeof window === "undefined") return;
  if (!live) {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    live = createEngine(new AC());
    live.ctx.addEventListener("statechange", () => { if (soundRunning() && wantAmb) live?.startAmbient(); notify(); });
  }
  live.setMuted(muted);
  if (live.ctx.state !== "running") (live.ctx as AudioContext).resume().then(() => { if (soundRunning() && wantAmb) live?.startAmbient(); notify(); }, () => { /* still blocked */ });
  else if (wantAmb) live.startAmbient();
}
/** The night-sky music: plays while wanted, as soon as the browser lets it. */
export function wantAmbient(w: boolean) {
  wantAmb = w;
  if (!w) live?.stopAmbient(3);
  else if (soundRunning()) live?.startAmbient();
}
export function setMuted(m: boolean) { muted = m; live?.setMuted(m); notify(); }
