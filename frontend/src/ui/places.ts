// Offline place search: towns, postal codes and coordinates.
import type { Place } from "../astro/sky.ts";
import names from "../data/places.json";

const { zones, regions, countries } = names as unknown as {
  zones: string[];
  /** Region, its postal abbreviation, and country code. */
  regions: [string, string, string][];
  countries: Record<string, string>;
};

export interface Found extends Place {
  note: string;
}
interface Town {
  name: string;
  /** A second name, such as Cologne for Köln. */
  other: string;
  region: number;
  lat: number;
  lon: number;
  zone: number;
}

const unpack = async (load: Promise<{ bytes: Uint8Array<ArrayBuffer> }>): Promise<string[]> => {
  const { bytes } = await load;
  const text = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
  return (await new Response(text).text()).split("\n");
};
const read = (line: string): Town => {
  const [name, other, region, lat, lon, zone] = line.split("\t");
  return { name, other, region: +region, lat: +lat / 100, lon: +lon / 100, zone: +zone };
};
/** Load once, but try again after a failure. */
const once = <T>(load: () => Promise<T>) => {
  let kept: Promise<T> | undefined;
  return () => (kept ??= load().catch((e) => {
    kept = undefined;
    throw e;
  }));
};
const major = once(async () => (await unpack(import("../data/packed/towns-major.ts"))).map(read));
const towns = once(async () => {
  const [a, b] = await Promise.all([major(), unpack(import("../data/packed/towns-minor.ts"))]);
  const all = [...a, ...b.map(read)];
  // Spelled plainly once, up front, so that each keystroke is quick.
  const keys = plain(all.map((t) => `${t.name}\t${t.other}`).join("\n")).split("\n");
  return { all, keys };
});

interface Codes {
  country: string;
  /** Length of a whole code, where codes are all digits. */
  full: number;
  codes: string[];
  lat: number[];
  lon: number[];
}
const postal = once(async (): Promise<Codes[]> => {
  const lines = await unpack(import("../data/packed/postal.ts"));
  const sums = (line: string) => {
    let at = 0;
    return line.split(" ").map((n) => (at += +n) / 100);
  };
  const blocks: Codes[] = [];
  for (let i = 0; i < lines.length; i += 4) {
    const [country, full] = lines[i].split(" ");
    let last = "";
    const codes = lines[i + 1].split(" ").map((c) => (last = last.slice(0, +c[0]) + c.slice(1)));
    blocks.push({ country, full: +full, codes, lat: sums(lines[i + 2]), lon: sums(lines[i + 3]) });
  }
  return blocks;
});
/** US codes, by themselves so that small places keep their own names. */
const zips = once(async () => {
  const lines = await unpack(import("../data/packed/zips.ts"));
  return { codes: lines.map((l) => l.slice(0, 5)), town: (i: number) => read(lines[i].slice(6)) };
});

const LETTERS: Record<string, string> = { ø: "o", ł: "l", đ: "d", ð: "d", ı: "i", ß: "ss", æ: "ae", œ: "oe", þ: "th" };
/** Lower case, without accents, apostrophes or full stops. */
const plain = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f'’‘ʻʼ`.]/g, "").replace(/[-–/]/g, " ")
    .replace(/[øłđðıßæœþ]/g, (c) => LETTERS[c]);

/** "-33.9, 151.2", "33.9 S 151.2 E" or 33°54'0"S 151°12'0"E to numbers. */
export function parseCoordinates(s: string): [number, number] | null {
  const part = `([+-]?\\d+(?:\\.\\d+)?)\\s*°?\\s*(?:(\\d+(?:\\.\\d+)?)\\s*['’′]\\s*)?(?:(\\d+(?:\\.\\d+)?)\\s*["”″]\\s*)?`;
  const m = s.trim().replace(/[()]/g, "").replace(/\u2212/g, "-")
    .match(new RegExp(`^${part}([NS])?[\\s,;]+${part}([EW])?$`, "i"));
  if (!m) return null;
  const value = (d: string, min = "0", sec = "0", flip: boolean) =>
    (Math.abs(+d) + +min / 60 + +sec / 3600) * (d.startsWith("-") !== flip ? -1 : 1);
  const lat = value(m[1], m[2], m[3], m[4]?.toUpperCase() === "S");
  const lon = value(m[5], m[6], m[7], m[8]?.toUpperCase() === "W");
  return Math.abs(lat) <= 90 && Math.abs(lon) <= 180 ? [lat, lon] : null;
}
export const formatCoordinates = (lat: number, lon: number) =>
  `${Math.abs(lat).toFixed(1)}° ${lat < 0 ? "S" : "N"}, ${Math.abs(lon).toFixed(1)}° ${lon < 0 ? "W" : "E"}`;

/** The nearest of some towns, and how far off it is in degrees. */
function nearest(list: Town[], lat: number, lon: number): { town: Town; away: number } {
  const r = Math.PI / 180;
  const sin = Math.sin(lat * r), cos = Math.cos(lat * r);
  let best = -2, town = list[0];
  for (const t of list) {
    const d = sin * Math.sin(t.lat * r) + cos * Math.cos(t.lat * r) * Math.cos((lon - t.lon) * r);
    if (d > best) (best = d), (town = t);
  }
  return { town, away: Math.acos(Math.min(1, best)) / r };
}

/** Time zone of the nearest larger town, or a nautical one far out at sea. */
export async function zoneAt(lat: number, lon: number): Promise<string> {
  const { town, away } = nearest(await major(), lat, lon);
  if (away < 8) return zones[town.zone];
  if (Math.abs(lat) > 85) return "UTC";
  const h = Math.round(lon / 15);
  return h ? `Etc/GMT${h > 0 ? "-" : "+"}${Math.abs(h)}` : "UTC";
}

/** The largest town in a time zone that passes a test, trying each test in turn. */
export async function largestIn(...tests: ((zone: string) => boolean)[]): Promise<Place> {
  const list = await major();
  for (const test of tests) {
    const ok = zones.map(test);
    const town = list.find((t) => ok[t.zone]);
    if (town) return found(town);
  }
  return found(list[0]);
}

const regionNote = (t: Town) => {
  const [region, , country] = regions[t.region];
  return [region !== t.name && region, countries[country]].filter(Boolean).join(", ");
};
const found = (t: Town, name = t.name, note = regionNote(t)): Found =>
  ({ name, note, latitude: t.lat, longitude: t.lon, elevation: 0, timeZone: zones[t.zone] });

/** A point on the map, named after the town it is in or near. */
export async function placeAt(latitude: number, longitude: number): Promise<Found> {
  const at = { latitude, longitude, elevation: 0 };
  const { town, away } = nearest((await towns()).all, latitude, longitude);
  return away < 0.25
    ? { ...at, name: town.name, note: `${regionNote(town)}, ${formatCoordinates(latitude, longitude)}`, timeZone: zones[town.zone] }
    : { ...at, name: formatCoordinates(latitude, longitude), note: "These coordinates", timeZone: await zoneAt(latitude, longitude) };
}

const ALIKE = [["saint ", "st "], ["mount ", "mt "], ["fort ", "ft "]];
/** "st louis" and "saint louis" are the same search. */
const spellings = (q: string) => {
  const pair = ALIKE.find((p) => p.some((w) => q.startsWith(w)));
  return pair ? pair.map((w) => w + q.slice(q.indexOf(" ") + 1)) : [q];
};
const NICK: Record<string, string> = { us: "usa", "united states": "usa", "united kingdom": "uk", england: "uk", gb: "uk", scotland: "uk", wales: "uk" };

/** Regions that "mi", "michigan" or "usa" could mean. */
function regionsLike(q: string, partly: boolean): Set<number> {
  const like = new Set<number>(), exact = new Set<number>();
  regions.forEach(([region, short, country], i) => {
    const full = plain(countries[country] ?? "");
    if (q === short.toLowerCase() || q === plain(region) || (NICK[q] ?? q) === full) exact.add(i);
    else if (partly && q.length > 2 && (plain(region).startsWith(q) || full.startsWith(q))) like.add(i);
  });
  return exact.size ? exact : like;
}

/** How a code goes on after its area, in countries that only publish the area. */
const INWARD: Record<string, RegExp> = {
  GB: /^\d([A-Z]{0,2})$/, IM: /^\d([A-Z]{0,2})$/, JE: /^\d([A-Z]{0,2})$/, GG: /^\d([A-Z]{0,2})$/,
  CA: /^\d([A-Z]\d?)?$/, NL: /^[A-Z]{1,2}$/, IE: /^[A-Z\d]{1,4}$/, MT: /^\d{1,4}$/, AR: /^[A-Z]{3}$/,
};
/** Countries that list where each run of codes starts, and the digits that must agree. */
const RUNS: Record<string, number> = { BR: 1, CL: 2, CN: 2 };
const PLATES: Record<string, string> = { A: "AT", B: "BE", D: "DE", E: "ES", F: "FR", I: "IT", L: "LU", UK: "GB" };

/** Codes written in a way that gives the country away. */
const SHAPES: [RegExp, string[]][] = [
  [/^\d{3}-\d{4}$/, ["JP"]], [/^\d{4}-\d{3}$/, ["PT"]], [/^\d{5}-\d{3}$/, ["BR"]], [/^\d{2}-\d{3}$/, ["PL"]],
  [/^\d{5}-\d{4}$/, ["US"]], [/^\d{3} \d{2}$/, ["SE", "CZ", "SK", "GR"]],
];

const above = (codes: string[], code: string) => {
  let lo = 0, hi = codes.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (codes[mid] < code) lo = mid + 1;
    else hi = mid;
  }
  return lo;
};
/** Where a code stands in a country's list, whole or only begun. */
function match({ country, codes, full }: Codes, code: string): { at: number; whole: boolean }[] {
  const lettered = /[A-Z]/.test(codes[0] + codes[codes.length - 1]);
  if (!lettered && /\D/.test(code.slice(0, full))) return [];
  const to = above(codes, code);
  for (let n = code.length; n >= 2; n--) {
    const start = code.slice(0, n), rest = code.slice(n);
    const at = n === code.length ? to : above(codes, start);
    if (codes[at] !== start) continue;
    if (!rest || (INWARD[country]?.test(rest) && (lettered || n === full)) || (!lettered && code.length <= full))
      return [{ at, whole: lettered || code.length >= full }];
  }
  const run = RUNS[country];
  if (run && code.length === full && codes[to - 1]?.slice(0, run) === code.slice(0, run)) return [{ at: to - 1, whole: true }];
  const begun = [];
  for (let at = to; begun.length < 3 && codes[at]?.startsWith(code); at++) begun.push({ at, whole: false });
  return begun;
}

const distance = (a: { latitude: number; longitude: number }, b: { latitude: number; longitude: number }) => {
  const r = Math.PI / 180;
  return Math.acos(Math.min(1, Math.sin(a.latitude * r) * Math.sin(b.latitude * r) +
    Math.cos(a.latitude * r) * Math.cos(b.latitude * r) * Math.cos((a.longitude - b.longitude) * r)));
};

interface Hit {
  country: string;
  place: Found;
}
/** Postal codes, with any country's or town's name before or after. Home country first, then nearest. */
async function findCodes(query: string, home: Place | undefined, max: number): Promise<Found[]> {
  if (!/\d/.test(query)) return [];
  const [us, world, { all }] = await Promise.all([zips(), postal(), towns()]);
  const squash = (s: string) => s.toUpperCase().replace(/[\s.–-]/g, "");
  // Every way to read it as a code and a place: "10115 Berlin", "UK SW1A 1AA".
  const ways: { text: string; where: string; country?: string }[] = [{ text: query, where: "" }];
  const prefix = squash(query).match(/^([A-Z]{1,2})(\d{3,}[A-Z]{0,3})$/);
  if (prefix) ways.push({ text: prefix[2], where: "", country: PLATES[prefix[1]] ?? prefix[1] });
  if (/^\s*[a-z]\d{4}([a-z]{3})?\s*$/i.test(query)) ways.push({ text: squash(query).slice(1, 5), where: "", country: "AR" });
  const words = query.trim().split(/[\s,]+/);
  for (let n = 1; n < words.length; n++) {
    const a = words.slice(0, n).join(" "), b = words.slice(n).join(" ");
    if (/\d/.test(a) && !/\d/.test(b)) ways.push({ text: a, where: plain(b) });
    if (/\d/.test(b) && !/\d/.test(a)) ways.push({ text: b, where: plain(a) });
  }
  const mine = home && regions[nearest(await major(), home.latitude, home.longitude).town.region][2];
  let begun: Found[] = [];
  for (const { text, where, country } of ways) {
    const code = squash(text), typed = text.trim().toUpperCase();
    const only = country ? [country] : SHAPES.find(([shape]) => shape.test(typed))?.[1];
    if (code.length < 2 || code.length > 10 || !/^[A-Z\d]+$/.test(code)) continue;
    const like = where ? regionsLike(where, true) : undefined;
    // The town may be one a little way off: SW1A is Westminster, but also London.
    const fits = (t: Town) =>
      !like || like.has(t.region) || regions[t.region][2].toLowerCase() === where ||
      locals(all, regions[t.region][2]).some((o) =>
        Math.abs(o.lat - t.lat) < 0.3 && Math.abs(o.lon - t.lon) < 0.5 &&
        [o.name, o.other].some((n) => plain(n).startsWith(where)));
    const whole: Hit[] = [], part: Hit[] = [];
    const zip = code.match(/^(\d{3,5})(\d{4})?$/)?.[1];
    if (zip && (zip.length === 5 || code.length === zip.length) && (!only || only.includes("US")))
      for (let i = above(us.codes, zip); us.codes[i]?.startsWith(zip); i++) {
        const t = us.town(i);
        if (fits(t)) (zip.length === 5 ? whole : part).push({ country: "US", place: found(t, t.name, `${us.codes[i]}, ${regionNote(t)}`) });
        if (part.length >= max) break;
      }
    for (const block of world) {
      if (only && !only.includes(block.country)) continue;
      for (const { at, whole: is } of match(block, code)) {
        const spot = { latitude: block.lat[at], longitude: block.lon[at] };
        const { town } = nearest(locals(all, block.country), spot.latitude, spot.longitude);
        if (!fits(town)) continue;
        const shown = is ? typed : block.codes[at];
        (is ? whole : part).push({ country: block.country, place: { ...found(town, town.name, `${shown}, ${regionNote(town)}`), ...spot } });
      }
    }
    const sorted = (list: Hit[]) => {
      if (home) list.sort((a, b) => +(b.country === mine) - +(a.country === mine) || distance(a.place, home) - distance(b.place, home));
      return list.slice(0, max).map((h) => h.place);
    };
    if (whole.length) return sorted(whole);
    if (!begun.length && code.length > 2) begun = sorted(part);
  }
  return begun;
}
const byCountry = new Map<string, Town[]>();
const locals = (all: Town[], country: string) => {
  if (!byCountry.size)
    for (const t of all) {
      const c = regions[t.region][2];
      byCountry.has(c) ? byCountry.get(c)!.push(t) : byCountry.set(c, [t]);
    }
  return byCountry.get(country) ?? all;
};

/** Towns, postal codes or coordinates. Codes near home come first. */
export async function findPlaces(query: string, home?: Place, max = 7): Promise<Found[]> {
  const xy = parseCoordinates(query);
  if (xy) return [await placeAt(...xy)];
  const codes = await findCodes(query, home, max);
  if (codes.length) return codes;

  const q = plain(query).replace(/\s+/g, " ").replace(/\s*,\s*/g, ",").trim().replace(/,$/, "");
  if (q.length < 2) return [];
  const { all, keys } = await towns();
  const look = (name: string, where?: Set<number>): Found[] => {
    const best: Found[][] = [[], [], []];
    const ways = spellings(name);
    for (let i = 0; i < all.length && best[0].length < max; i++) {
      const way = ways.find((w) => keys[i].includes(w));
      if (!way || (where && !where.has(all[i].region))) continue;
      const at = keys[i].indexOf(way), tab = keys[i].indexOf("\t");
      const second = at > tab, start = second ? tab + 1 : 0, end = second ? keys[i].length : tab;
      const rank = at > start ? 2 : way.length === end - start ? 0 : 1;
      if (best[rank].length < max) best[rank].push(found(all[i], second ? all[i].other : undefined));
    }
    return best.flat().slice(0, max);
  };
  const [name, where] = q.split(",");
  if (where) return look(name, regionsLike(where, true));
  const hits = look(name);
  // "midland mi" has no comma, so see whether the end of it is a region.
  const words = name.split(" ");
  for (let n = words.length - 1; n > 0 && hits.length < max; n--) {
    const region = regionsLike(words.slice(n).join(" "), false);
    if (region.size) hits.push(...look(words.slice(0, n).join(" "), region));
  }
  return hits.slice(0, max);
}

/** Where this device is, from the browser. */
export async function whereAmI(): Promise<Found> {
  if (!isSecureContext || !navigator.geolocation)
    throw new Error("Browsers only share your location with pages opened over https. Type a postal code or your coordinates instead.");
  const spot = await new Promise<GeolocationPosition>((resolve, reject) =>
    navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 15_000, maximumAge: 600_000 }),
  ).catch((e: GeolocationPositionError) => {
    throw new Error(e.code === 1
      ? "Location is turned off for this page. You can allow it in the browser, or type a postal code or coordinates."
      : "This device could not find its location. Type a postal code or coordinates instead.");
  });
  // About a kilometre is plenty for the sky.
  const round = (n: number) => Math.round(n * 100) / 100;
  return placeAt(round(spot.coords.latitude), round(spot.coords.longitude));
}

/** Skies worth a visit. */
export const WONDERS: Found[] = [
  { name: "Mauna Kea", note: "Summit observatories, Hawaii", latitude: 19.82, longitude: -155.47, elevation: 4205, timeZone: "Pacific/Honolulu" },
  { name: "Atacama Desert", note: "Darkest skies on Earth, Chile", latitude: -24.63, longitude: -70.4, elevation: 2635, timeZone: "America/Santiago" },
  { name: "Aoraki / Mount Cook", note: "Dark sky reserve, New Zealand", latitude: -43.73, longitude: 170.1, elevation: 730, timeZone: "Pacific/Auckland" },
  { name: "North Pole", note: "The sky turns level, stars never set", latitude: 89.99, longitude: 0, elevation: 0, timeZone: "UTC" },
];
