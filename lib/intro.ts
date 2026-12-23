/** Direct links (#about ...) and "reduce motion" skip the intro video and open the room straight away. */
export function shouldSkipIntro(): boolean {
  if (typeof window === "undefined") return false;
  return window.location.hash.length > 1 || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
