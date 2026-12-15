export type SectionKey = "about" | "skills" | "work" | "contact";
export const SECTIONS: SectionKey[] = ["about", "skills", "work", "contact"];

/** Shared between the camera rig and the wardrobe so the door opens in time with the move. */
export type IntroState = { start: number };

/** Seconds the opening camera move takes. */
export const INTRO_SECONDS = 3.4;
/** The door starts swinging open this long after the move begins, and takes this long. */
export const DOOR_DELAY = 1.25;
export const DOOR_DURATION = 1.1;
