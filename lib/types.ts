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
};
export const createEnv = (): Env => ({ world: 0, lamps: 0, bulbs: 0, day: 0, sash: 0, flood: 0 });
export type EnvRef = { current: Env };

/** What the prologue leaves for the camera rig: where to keep looking, or skip the move entirely. */
export type Handoff = { look: [number, number, number] | null; skip: boolean };