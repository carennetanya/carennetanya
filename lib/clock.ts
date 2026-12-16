/** Caren lives in Surabaya (WIB, UTC+7, no daylight saving). */
export const CAREN_ZONE = "Asia/Jakarta";
export type ClockWho = "you" | "caren";

export interface Clock { h: number; m: number; s: number; label: string }

/** The wall-clock time in a time zone. With no zone it is the visitor's own, wherever they are. */
export function clockIn(zone?: string, d: Date = new Date()): Clock {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: zone, hourCycle: "h23", hour: "2-digit", minute: "2-digit", second: "2-digit" }).formatToParts(d);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value ?? 0);
  const h = get("hour") % 24, m = get("minute"), s = get("second");
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return { h, m, s, label: `${h12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}` };
}

export const zoneOf = (who: ClockWho) => (who === "caren" ? CAREN_ZONE : undefined);
