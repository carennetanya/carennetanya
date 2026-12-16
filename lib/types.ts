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
 * prologue raises it step by step: window glow, then lamps and fairy lights, then daylight.
 */
export type Env = {
  window: number; // glow of the sky seen through the window
  lamps: number;  // nightstand, desk and floor lamps, laptop screen
  bulbs: number;  // fairy lights and their wire
  day: number;    // room-wide light and background colour
  sash: number;   // 0 = window shut, 1 = both sashes wide open
  flood: number;  // light pouring in through the opened window
};
export const createEnv = (): Env => ({ window: 0, lamps: 0, bulbs: 0, day: 0, sash: 0, flood: 0 });
export type EnvRef = { current: Env };
