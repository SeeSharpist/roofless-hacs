// Things that happen: meteor showers, close pairs, eclipses, Moon phases.
import {
  astro as A, DAY, HOUR, PLANETS, altAzOf, angleDiff, apply, bodyAltAz,
  bodyVector, horizonMatrix, nightOf, observerOf, radec, separation,
  type BodyId, type Night, type Place, type Vec,
} from "../astro/sky.ts";
import { starByName } from "../data/index.ts";
import { SHOWERS, type Shower } from "./content.ts";
import { capital, compass, the } from "./words.ts";

/** Solar longitude for J2000, the coordinate meteor showers keep time by. */
export function solarLongitude(t: Date): number {
  const years = (+t - Date.UTC(2000, 0, 1, 12)) / (365.25 * DAY);
  return A.SunPosition(t).elon - 0.01397 * years;
}
/** Days from t to the shower's nearest peak; negative once it is past. */
export const daysToPeak = (s: Shower, t: Date) =>
  angleDiff(s.peak, solarLongitude(t)) / 0.9856;

export function activeShower(t: Date): { shower: Shower; days: number } | null {
  const found = SHOWERS.map((shower) => ({ shower, days: daysToPeak(shower, t) }))
    .filter(({ shower, days }) => days <= shower.before && days >= -shower.after)
    .sort((a, b) => b.shower.zhr - a.shower.zhr);
  return found[0] ?? null;
}

/** Meteors an hour one person can expect. */
export function meteorRate(
  s: Shower, days: number, radiantAlt: number, limit: number,
): number {
  const fade = Math.exp(-Math.abs(days) / Math.max(0.6, (s.before + s.after) / 4));
  const dark = 2.3 ** (Math.min(6.5, limit) - 6.5);
  return s.zhr * fade * dark * Math.max(0, Math.sin((radiantAlt * Math.PI) / 180));
}

export interface Pair {
  a: BodyId;
  b: string;
  dirA: Vec;
  dirB: Vec;
  degrees: number;
}
const BRIGHT = ["Aldebaran", "Regulus", "Spica", "Antares", "Pollux"];
const WANDERERS: BodyId[] = ["Moon", "Venus", "Jupiter", "Mars", "Saturn", "Mercury"];

/** Close pairs of bright things, tightest first. */
export function pairs(p: Place, t: Date, max = 5): Pair[] {
  const at = WANDERERS.map((id) => ({ id: id as string, v: bodyVector(id, p, t).dir }));
  const fixed = [
    ...BRIGHT.map((id) => ({ id, v: starByName(id)!.v })),
    { id: "the Pleiades", v: radec(56.75, 24.12) },
  ];
  const out: Pair[] = [];
  at.forEach((a, i) => {
    for (const b of [...at.slice(i + 1), ...fixed]) {
      const degrees = separation(a.v, b.v);
      if (degrees <= max)
        out.push({ a: a.id as BodyId, b: b.id, dirA: a.v, dirB: b.v, degrees });
    }
  });
  return out.sort((x, y) => x.degrees - y.degrees);
}

export interface LunarEclipse {
  kind: string;
  peak: Date;
  /** Partial phase, or the whole penumbral one when it never gets darker. */
  begin: Date;
  end: Date;
  total: boolean;
}
const minutes = (t: Date, m: number) => new Date(+t + m * 60_000);

/** A lunar eclipse whose peak this night can see. */
export function lunarEclipse(n: Night, p: Place): LunarEclipse | null {
  const e = A.SearchLunarEclipse(n.start);
  const peak = e.peak.date;
  if (peak > n.end || bodyAltAz("Moon", p, peak).alt < 3) return null;
  const half = e.sd_partial || e.sd_penum;
  return {
    kind: e.kind, peak, total: e.kind === "total",
    begin: minutes(peak, -half), end: minutes(peak, half),
  };
}

export interface Upcoming {
  date: Date;
  text: string;
}

/** The next few weeks' highlights after a night, soonest first. */
export function upcoming(n: Night, p: Place, days = 35, max = 4): Upcoming[] {
  const from = n.end;
  const until = +from + days * DAY;
  const out: (Upcoming & { weight: number })[] = [];
  const add = (date: Date, text: string, weight: number) => {
    if (+date > +from && +date < until) out.push({ date, text, weight });
  };

  const full = A.SearchMoonPhase(180, from, 35);
  const dark = A.SearchMoonPhase(0, from, 35);
  if (dark) add(dark.date, "New Moon, the darkest nights for faint things", 2);

  for (const s of SHOWERS) {
    const d = daysToPeak(s, from);
    if (d > 0 && s.zhr >= 10)
      add(new Date(+from + d * DAY), `${s.name} meteor shower peaks`, 3 + s.zhr / 50);
  }

  const lunar = A.SearchLunarEclipse(from);
  if (bodyAltAz("Moon", p, lunar.peak.date).alt > 0 && lunar.kind !== "penumbral")
    add(lunar.peak.date, `${capital(lunar.kind)} lunar eclipse`, 9);
  // A total or partial eclipse already says the Moon is full.
  if (full && !out.some((x) => Math.abs(+x.date - +full.date) < DAY))
    add(full.date, "Full Moon", 1);
  try {
    const solar = A.SearchLocalSolarEclipse(from, observerOf(p));
    if (solar.peak.altitude > 0)
      add(
        solar.peak.time.date,
        `${capital(solar.kind)} solar eclipse. Eclipse glasses are a must`, 10,
      );
  } catch {
    // None found for this place: nothing to announce.
  }

  const year = A.Seasons(new Date(from).getUTCFullYear());
  const next = A.Seasons(new Date(from).getUTCFullYear() + 1);
  for (const [t, name] of [
    [year.mar_equinox, "Equinox: day and night are nearly equal"],
    [year.jun_solstice, p.latitude < 0 ? "Winter solstice, the longest night" : "Summer solstice, the shortest night"],
    [year.sep_equinox, "Equinox: day and night are nearly equal"],
    [year.dec_solstice, p.latitude < 0 ? "Summer solstice, the shortest night" : "Winter solstice, the longest night"],
    [next.mar_equinox, "Equinox: day and night are nearly equal"],
  ] as [A.AstroTime, string][])
    if (Math.abs(p.latitude) > 15) add(t.date, name, 1.5);

  // Closest approach of each pair, sampled at dusk and before dawn.
  const best = new Map<string, Upcoming & { deg: number }>();
  for (let d = 0; d < Math.min(days, 21); d++) {
    const night = nightOf(new Date(+from + d * DAY + HOUR), p);
    for (const t of [night.nautical, night.nauticalEnd]) {
      if (!t) continue;
      const m = horizonMatrix(p, t);
      for (const pair of pairs(p, t, 4)) {
        if (Math.asin(apply(m, pair.dirA)[2]) < 0.12) continue;
        if (!PLANETS.includes(pair.a) && !PLANETS.includes(pair.b as BodyId)) continue;
        const key = `${pair.a}/${pair.b}`;
        const old = best.get(key);
        if (old && old.deg <= pair.degrees) continue;
        const when = +t < +night.darkest ? "after sunset" : "before sunrise";
        best.set(key, {
          deg: pair.degrees, date: t,
          text: `${capital(the(pair.a))} close to ${the(pair.b as BodyId)}, in the ${compass(altAzOf(pair.dirA, p, t).az)} ${when}`,
        });
      }
    }
  }
  for (const b of best.values()) add(b.date, b.text, 5 - b.deg / 2);

  return out
    .sort((a, b) => b.weight - a.weight)
    .slice(0, max)
    .sort((a, b) => +a.date - +b.date)
    .map(({ date, text }) => ({ date, text }));
}
