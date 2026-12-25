// Small wording helpers shared by the tour and the info cards.
import type { AltAz, BodyId } from "../astro/sky.ts";
import { mod } from "../astro/sky.ts";

export interface Format {
  timeZone: string;
  /** Locale for dates and times. */
  locale: string;
  hour12: boolean;
  miles: boolean;
}

export const time = (d: Date, f: Format) =>
  new Intl.DateTimeFormat(f.locale, {
    timeZone: f.timeZone, hour: f.hour12 ? "numeric" : "2-digit",
    minute: "2-digit",
    hourCycle: f.hour12 ? "h12" : "h23",
  }).format(d);
export const date = (d: Date, f: Format, weekday: "short" | "long" = "short") =>
  new Intl.DateTimeFormat(f.locale, {
    timeZone: f.timeZone, weekday, day: "numeric", month: weekday,
  }).format(d);

const POINTS = [
  "north", "north-east", "east", "south-east",
  "south", "south-west", "west", "north-west",
];
export const compass = (az: number) => POINTS[Math.round(mod(az, 360) / 45) % 8];

const COUNT = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight"];
export const words = (n: number) => COUNT[n] ?? String(n);

/** How high, in the fists-at-arm's-length stargazers use. */
export function height(alt: number): string {
  if (alt > 78) return "almost straight overhead";
  if (alt > 65) return "very high up";
  if (alt < 7) return "right down on the horizon";
  const n = Math.round(alt / 10);
  return `about ${words(n)} fist${n === 1 ? "" : "s"} above the horizon`;
}

/** "Look south-east, about three fists above the horizon." */
export function where({ alt, az }: AltAz): string {
  if (alt > 78) return "Look almost straight overhead.";
  return `Look ${compass(az)}, ${height(alt)}.`;
}

export const list = (a: string[]) =>
  a.length < 2 ? (a[0] ?? "") : `${a.slice(0, -1).join(", ")} and ${a[a.length - 1]}`;

const round = (n: number, digits = 3) => {
  const p = 10 ** Math.max(0, Math.floor(Math.log10(n)) + 1 - digits);
  return Math.round(n / p) * p;
};
export function distance(km: number, f: Format): string {
  const n = f.miles ? km * 0.621371 : km;
  const unit = f.miles ? "miles" : "km";
  return n >= 1e6
    ? `${round(n / 1e6).toLocaleString(f.locale)} million ${unit}`
    : `${round(n).toLocaleString(f.locale)} ${unit}`;
}
/** How long light takes to cover a distance in AU. */
export function lightTime(au: number): string {
  const min = au * 8.3168;
  if (min < 1) return `${(min * 60).toFixed(1)} seconds`;
  if (min < 90) return `${Math.round(min)} minutes`;
  const h = Math.floor(min / 60), m = Math.round(min % 60);
  return `${h} hour${h > 1 ? "s" : ""}${m ? ` ${m} minutes` : ""}`;
}

export const signed = (m: number) =>
  (m < 0 ? "−" : "") + Math.abs(m).toFixed(1);

export const the = (b: BodyId) => (b === "Moon" || b === "Sun" ? `the ${b}` : b);
export const capital = (s: string) => s[0].toUpperCase() + s.slice(1);

export function phaseName(age: number): string {
  if (age < 6 || age > 354) return "New Moon";
  if (age < 84) return "Waxing crescent";
  if (age < 96) return "First quarter";
  if (age < 173) return "Waxing gibbous";
  if (age <= 187) return "Full Moon";
  if (age < 264) return "Waning gibbous";
  if (age <= 276) return "Last quarter";
  return "Waning crescent";
}
