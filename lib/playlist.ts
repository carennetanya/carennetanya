import { useSyncExternalStore } from "react";

/** Caren's playlist. Add more tracks here: { id: YouTube video id, title, by }. */
export const TRACKS = [
  { id: "boMFsedHSBg", title: "I Choose You", by: "keshi" },
  { id: "aBTH6D0UL-Q", title: "The Christmas Song", by: "Camila Cabello & Shawn Mendes" },
];

type State = { open: boolean; idx: number; paused: boolean };
let state: State = { open: false, idx: 0, paused: false };
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());
const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
const get = () => state;

export const player = {
  get,
  set(p: Partial<State>) {
    const next = { ...state, ...p };
    if (next.open === state.open && next.idx === state.idx && next.paused === state.paused) return;
    state = next;
    emit();
  },
  /** tapping the music box: it opens, and Caren's playlist starts from the first song */
  toggleBox() {
    if (!state.open) player.set({ open: true, idx: 0, paused: false });
    else player.set({ open: false });
  },
  next() { player.set({ idx: (state.idx + 1) % TRACKS.length, paused: false }); },
  prev() { player.set({ idx: (state.idx - 1 + TRACKS.length) % TRACKS.length, paused: false }); },
  togglePause() { player.set({ paused: !state.paused }); },
};

export const usePlayer = () => useSyncExternalStore(subscribe, get, get);