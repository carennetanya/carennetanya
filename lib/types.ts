export type SectionKey = "about" | "skills" | "work" | "contact";
export const SECTIONS: SectionKey[] = ["about", "skills", "work", "contact"];

/** Shared between the camera rig and the wardrobe so the door opens in time with the move. */
export type IntroState = { start: number };

/** Seconds the opening camera move takes. */
export const INTRO_SECONDS = 3.4;
/** The door starts swinging open this long after the move begins, and takes this long. */
export const DOOR_DELAY = 1.25;
export const DOOR_DURATION = 1.1;

/**
 * Lighting state shared by the whole scene. Everything starts at 0 (pitch black) and the
 * prologue raises it step by step: the night world outside, then the lamps and fairy lights,
 * then the moonlight inside the room.
 */
export type Env = {
  world: number; // the night city, sky and exterior wall (0 = invisible)
  lamps: number; // room light, nightstand, desk and floor lamps, laptop screen
  bulbs: number; // fairy lights and their wire
  day: number;   // soft moonlit ambient light inside the room
  sash: number;  // 0 = window shut, 1 = both sashes wide open
  flood: number; // warm light spilling out of the opened window
  sun: number;   // 0 = night, 1 = full daylight (driven by Real time mode)
  xmas: number;  // 0..1, Christmas decorations and coloured lights
  ln: number;    // 0..1, nightstand lamp switched on
  lf: number;    // 0..1, floor lamp switched on
  ld: number;    // 0..1, desk lamp switched on
  lit: number;   // 0..1, how much of the room is lit (the lamps share it equally; daylight lights it all)
};
export const createEnv = (): Env => ({ world: 0, lamps: 0, bulbs: 0, day: 0, sash: 0, flood: 0, sun: 0, xmas: 0, ln: 0, lf: 0, ld: 0, lit: 0 });
/** Lamps and fairy lights only glow when it is dark. */
export const lampK = (e: Env) => e.lamps * (1 - 0.95 * e.sun);
/** Ambient room brightness: a faint moonlit floor when every lamp is off, full brightness with all three on. */
export const roomK = (e: Env) => 0.14 + 0.86 * Math.max(e.lit, e.sun);
export const bulbK = (e: Env) => e.bulbs * (1 - 0.85 * e.sun);

/** Daylight 0..1 for a local clock hour: dark until ~6, up by ~7:30, down again from ~17:30 to ~19:30. */
export function daylightAt(hour: number) {
  const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  return ss(5.5, 7.5, hour) * (1 - ss(17.5, 19.5, hour));
}
export type EnvRef = { current: Env };

/** What the prologue leaves for the camera rig: where to keep looking, or skip the move entirely. */
export type Handoff = { look: [number, number, number] | null; skip: boolean };
