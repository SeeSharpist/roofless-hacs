// Everything about where things are. Positions are J2000 unit vectors; one
// rotation per moment turns them into the local horizon frame used for drawing:
// x = north, y = west, z = up (astronomy-engine's HOR frame).
import * as A from "astronomy-engine";

export type Vec = [number, number, number];
/** Row-major 3x3. */
export type Mat = [Vec, Vec, Vec];

export interface Place {
  name: string;
  latitude: number;
  longitude: number;
  elevation: number;
  timeZone: string;
}

export type BodyId =
  | "Sun" | "Moon" | "Mercury" | "Venus" | "Mars"
  | "Jupiter" | "Saturn" | "Uranus" | "Neptune";

export const PLANETS: BodyId[] = [
  "Mercury", "Venus", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune",
];
export const BODIES: BodyId[] = ["Sun", "Moon", ...PLANETS];

export const DEG = Math.PI / 180;
export const HOUR = 3_600_000;
export const DAY = 24 * HOUR;
export const clamp = (x: number, a: number, b: number) =>
  Math.min(b, Math.max(a, x));
export const mod = (x: number, n: number) => ((x % n) + n) % n;
/** Shortest signed difference between two angles in degrees. */
export const angleDiff = (a: number, b: number) => mod(a - b + 180, 360) - 180;

export const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: Vec, b: Vec): Vec => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
export const norm = (a: Vec): Vec => {
  const l = Math.hypot(...a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
export const apply = (m: Mat, v: Vec): Vec => [
  dot(m[0], v), dot(m[1], v), dot(m[2], v),
];
/** Inverse of a rotation applied to v. */
export const applyInverse = (m: Mat, v: Vec): Vec => [
  m[0][0] * v[0] + m[1][0] * v[1] + m[2][0] * v[2],
  m[0][1] * v[0] + m[1][1] * v[1] + m[2][1] * v[2],
  m[0][2] * v[0] + m[1][2] * v[1] + m[2][2] * v[2],
];
export const separation = (a: Vec, b: Vec) =>
  Math.atan2(Math.hypot(...cross(a, b)), dot(a, b)) / DEG;

/** RA and Dec in degrees, J2000, to a unit vector. */
export const radec = (ra: number, dec: number): Vec => [
  Math.cos(dec * DEG) * Math.cos(ra * DEG),
  Math.cos(dec * DEG) * Math.sin(ra * DEG),
  Math.sin(dec * DEG),
];
export const toRadec = (v: Vec): [number, number] => [
  mod(Math.atan2(v[1], v[0]) / DEG, 360),
  Math.asin(clamp(v[2], -1, 1)) / DEG,
];

export interface AltAz {
  alt: number;
  /** Degrees clockwise from north. */
  az: number;
}
export const toAltAz = (h: Vec): AltAz => ({
  alt: Math.asin(clamp(h[2], -1, 1)) / DEG,
  az: mod(-Math.atan2(h[1], h[0]) / DEG, 360),
});
export const fromAltAz = ({ alt, az }: AltAz): Vec => [
  Math.cos(alt * DEG) * Math.cos(az * DEG),
  -Math.cos(alt * DEG) * Math.sin(az * DEG),
  Math.sin(alt * DEG),
];

export const observerOf = (p: Place) =>
  new A.Observer(p.latitude, p.longitude, p.elevation || 0);

/** J2000 to horizon rotation for a place and moment. */
export function horizonMatrix(p: Place, t: Date): Mat {
  const r = A.Rotation_EQJ_HOR(new A.AstroTime(t), observerOf(p)).rot;
  // astronomy-engine stores rot[column][row].
  return [0, 1, 2].map((i) => [r[0][i], r[1][i], r[2][i]]) as Mat;
}

/** Topocentric J2000 direction and distance of a solar system body. */
export function bodyVector(id: BodyId, p: Place, t: Date) {
  const e = A.Equator(A.Body[id], t, observerOf(p), false, true);
  return { dir: radec(e.ra * 15, e.dec), dist: e.dist };
}

export const bodyAltAz = (id: BodyId, p: Place, t: Date) =>
  toAltAz(apply(horizonMatrix(p, t), bodyVector(id, p, t).dir));

export const altAzOf = (v: Vec, p: Place, t: Date) =>
  toAltAz(apply(horizonMatrix(p, t), v));

export const magnitudeOf = (id: BodyId, t: Date) =>
  A.Illumination(A.Body[id], t).mag;

const cons: Record<string, string> = {};
/** IAU constellation symbol holding a J2000 direction. */
export function constellationAt(v: Vec): string {
  const [ra, dec] = toRadec(v);
  const key = `${ra.toFixed(1)},${dec.toFixed(1)}`;
  return (cons[key] ??= A.Constellation(ra / 15, dec).symbol);
}

const KM_PER_AU = 149_597_870.7;
const RADIUS_KM: Record<BodyId, number> = {
  Sun: 695_700, Moon: 1737.4, Mercury: 2439.7, Venus: 6051.8, Mars: 3389.5,
  Jupiter: 69_911, Saturn: 58_232, Uranus: 25_362, Neptune: 24_622,
};
/** Apparent angular radius in degrees. */
export const angularRadius = (id: BodyId, distAu: number) =>
  Math.asin(RADIUS_KM[id] / (distAu * KM_PER_AU)) / DEG;
export const auToKm = (au: number) => au * KM_PER_AU;

// --- Rising and setting ------------------------------------------------------

export interface RiseSet {
  rise?: Date;
  set?: Date;
  /** Highest point after `from`. */
  transit: Date;
  transitAlt: number;
}

/** Next rise, set and culmination after `from`, for a body or a fixed point. */
export function riseSet(
  what: BodyId | Vec, p: Place, from: Date, days = 1.2,
): RiseSet {
  const obs = observerOf(p);
  let body: A.Body;
  if (typeof what === "string") body = A.Body[what];
  else {
    // The library wants of-date coordinates for a fixed star.
    const r = A.Rotation_EQJ_EQD(from);
    const v = A.RotateVector(
      r, new A.Vector(what[0], what[1], what[2], new A.AstroTime(from)),
    );
    const eq = A.EquatorFromVector(v);
    A.DefineStar(A.Body.Star1, eq.ra, eq.dec, 1000);
    body = A.Body.Star1;
  }
  const rise = A.SearchRiseSet(body, obs, +1, from, days)?.date;
  const set = A.SearchRiseSet(body, obs, -1, from, days)?.date;
  const hour = A.SearchHourAngle(body, obs, 0, from);
  return {
    rise, set,
    transit: hour.time.date,
    transitAlt: hour.hor.altitude,
  };
}

// --- The night -----------------------------------------------------------------

export interface Night {
  /** Local noon before and after the night. */
  start: Date;
  end: Date;
  sunset?: Date;
  sunrise?: Date;
  /** Sun 6, 12 and 18 degrees down; missing when it never gets there. */
  civil?: Date;
  nautical?: Date;
  astronomical?: Date;
  astronomicalEnd?: Date;
  nauticalEnd?: Date;
  /** Darkest moment and how far down the Sun is then. */
  darkest: Date;
  darkestSun: number;
}

/** UTC offset of a time zone at a moment, in ms. */
export function zoneOffset(t: Date, timeZone: string): number {
  const f = new Intl.DateTimeFormat("en-US", {
    timeZone, hourCycle: "h23", year: "numeric", month: "numeric",
    day: "numeric", hour: "numeric", minute: "numeric", second: "numeric",
  });
  const g: Record<string, number> = {};
  for (const x of f.formatToParts(t)) g[x.type] = +x.value;
  const local = Date.UTC(g.year, g.month - 1, g.day, g.hour, g.minute, g.second);
  return local - Math.floor(+t / 1000) * 1000;
}

/** The local-noon-to-local-noon span holding `t`. */
export function noonSpan(t: Date, timeZone: string): [Date, Date] {
  const off = zoneOffset(t, timeZone);
  const noon = Math.floor((+t + off - DAY / 2) / DAY) * DAY + DAY / 2;
  const at = (local: number) => {
    const guess = new Date(local - off);
    return new Date(local - zoneOffset(guess, timeZone));
  };
  return [at(noon), at(noon + DAY)];
}

/** Twilight times for the night inside one noon-to-noon span. */
export function nightOf(t: Date, p: Place): Night {
  const [start, end] = noonSpan(t, p.timeZone);
  const obs = observerOf(p);
  const days = (+end - +start) / DAY;
  const mid = A.SearchHourAngle(A.Body.Sun, obs, 12, start).time.date;
  const darkest = mid > end ? new Date((+start + +end) / 2) : mid;
  const down = (alt: number) =>
    A.SearchAltitude(A.Body.Sun, obs, -1, start, days, alt)?.date;
  const up = (alt: number, from = darkest) =>
    A.SearchAltitude(
      A.Body.Sun, obs, +1, from, (+end - +from) / DAY, alt,
    )?.date;
  return {
    start, end, darkest,
    darkestSun: bodyAltAz("Sun", p, darkest).alt,
    sunset: A.SearchRiseSet(A.Body.Sun, obs, -1, start, days)?.date,
    sunrise: A.SearchRiseSet(
      A.Body.Sun, obs, +1, darkest, (+end - +darkest) / DAY,
    )?.date,
    civil: down(-6), nautical: down(-12), astronomical: down(-18),
    astronomicalEnd: up(-18), nauticalEnd: up(-12),
  };
}

/** The night to show someone who asks at `now`: this one, or the next. */
export function tonight(now: Date, p: Place): Night {
  const n = nightOf(now, p);
  // Where it never gets dark, "tonight" is the dimmest moment, and then it is over.
  const over = n.darkestSun > -5 ? n.darkest : (n.nauticalEnd ?? n.sunrise ?? n.end);
  return now > over ? nightOf(new Date(+n.end + HOUR), p) : n;
}

// --- What can be seen ------------------------------------------------------------

/** Naked-eye limit at the zenith on a moonless night, by site. */
export type SkyQuality = "city" | "suburb" | "rural";
export const SITE_LIMIT: Record<SkyQuality, number> = {
  city: 3.8, suburb: 5, rural: 6.3,
};

/** Faintest magnitude visible, given site, twilight and moonlight. */
export function limitingMagnitude(
  site: SkyQuality, sunAlt: number, moonAlt = -90, moonLit = 0,
): number {
  let m = SITE_LIMIT[site];
  // Twilight: daylight hides all but Venus, and stars arrive over -4..-15.
  if (sunAlt > -15) {
    const s = clamp((sunAlt + 15) / 15, 0, 1);
    m -= 9.5 * s * s;
  }
  if (moonAlt > 0)
    m -= 1.6 * moonLit ** 2 * Math.min(1, moonAlt / 20) * (m > 4 ? 1 : 0.4);
  return m;
}

/** Magnitudes lost to air at an altitude in degrees. */
export function extinction(alt: number): number {
  if (alt < 0) return 6;
  const airmass = 1 / (Math.sin(alt * DEG) + 0.15 * (alt + 3.885) ** -1.253);
  return 0.2 * (Math.min(airmass, 25) - 1);
}

export const moonLit = (t: Date) =>
  A.Illumination(A.Body.Moon, t).phase_fraction;
/** 0 new, 90 first quarter, 180 full, 270 last quarter. */
export const moonAge = (t: Date) => A.MoonPhase(t);

export { A as astro };
