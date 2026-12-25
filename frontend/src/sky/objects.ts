// Everything that can be found, selected or searched for in the sky.
import {
  BODIES, PLANETS, altAzOf, astro as A, auToKm, bodyVector, constellationAt,
  extinction, limitingMagnitude, magnitudeOf, moonAge, moonLit, bodyAltAz,
  riseSet, type AltAz, type BodyId, type Night, type Place, type RiseSet,
  type SkyQuality, type Vec,
} from "../astro/sky.ts";
import {
  ASTERISM_FIGURES, CONSTELLATION_FIGURES, DEEP_SKY_OBJECTS, DEEP_TYPES,
  STARS,
} from "../data/index.ts";
import {
  ASTERISMS, CONSTELLATIONS, DEEP_SKY, PLANET_NOTES,
} from "../tour/content.ts";
import {
  distance, lightTime, phaseName, signed, time as clock, where, type Format,
} from "../tour/words.ts";

export type Kind = "body" | "star" | "deep" | "constellation" | "asterism";
export interface SkyObject {
  kind: Kind;
  id: string;
  name: string;
  /** Second line in lists. */
  note: string;
  /** Direction for everything that does not move among the stars. */
  v?: Vec;
}

export const bodyObject = (id: BodyId): SkyObject => ({
  kind: "body", id, name: id === "Moon" ? "The Moon" : id === "Sun" ? "The Sun" : id,
  note: PLANETS.includes(id) ? "Planet" : id === "Moon" ? "Our Moon" : "Our star",
});
export const starObject = (i: number): SkyObject => {
  const s = STARS[i];
  const con = CONSTELLATION_FIGURES[constellationAt(s.v)];
  return {
    kind: "star", id: String(i),
    name: s.name || genitive(s.desig) || "Star",
    note: `Star in ${con?.name ?? "the sky"}`, v: s.v,
  };
};
export const deepObject = (id: string): SkyObject => {
  const d = DEEP_SKY_OBJECTS.find((x) => x.id === id)!;
  return {
    kind: "deep", id, name: d.name || d.id,
    note: d.name ? `${DEEP_TYPES[d.type]}, ${d.id}` : DEEP_TYPES[d.type], v: d.v,
  };
};
export const constellationObject = (id: string): SkyObject => {
  const f = CONSTELLATION_FIGURES[id];
  return {
    kind: "constellation", id, name: f.name,
    note: f.english !== f.name ? `Constellation, ${f.english}` : "Constellation",
    v: f.center,
  };
};
const asterismObject = (id: string): SkyObject => ({
  kind: "asterism", id,
  name: ASTERISMS[id]?.title.replace(/^The /, "") ?? ASTERISM_FIGURES[id].name,
  note: "Star pattern", v: ASTERISM_FIGURES[id].center,
});

/** "α CMa" to "Alpha Canis Majoris". */
const GREEK: Record<string, string> = {
  α: "Alpha", β: "Beta", γ: "Gamma", δ: "Delta", ε: "Epsilon", ζ: "Zeta",
  η: "Eta", θ: "Theta", ι: "Iota", κ: "Kappa", λ: "Lambda", μ: "Mu", ν: "Nu",
  ξ: "Xi", ο: "Omicron", π: "Pi", ρ: "Rho", σ: "Sigma", τ: "Tau",
  υ: "Upsilon", φ: "Phi", χ: "Chi", ψ: "Psi", ω: "Omega",
};
export function genitive(desig: string): string {
  if (!desig) return "";
  const [a, con] = desig.split(" ");
  const letter = GREEK[a[0]] ? GREEK[a[0]] + (a.slice(1) ? ` ${a.slice(1)}` : "") : a;
  return `${letter} ${CONSTELLATION_FIGURES[con]?.genitive ?? con}`;
}

let index: { o: SkyObject; key: string; weight: number }[] | null = null;
const plain = (s: string) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
function buildIndex() {
  const out: { o: SkyObject; key: string; weight: number }[] = [];
  const add = (o: SkyObject, weight: number, ...more: string[]) =>
    out.push({ o, weight, key: [o.name, ...more].map(plain).join("|") });
  for (const b of BODIES) add(bodyObject(b), 9, b);
  for (const [id, f] of Object.entries(CONSTELLATION_FIGURES))
    add(constellationObject(id), 6 - f.rank, f.english, f.genitive);
  for (const id of Object.keys(ASTERISMS)) add(asterismObject(id), 6);
  for (const d of DEEP_SKY_OBJECTS)
    add(deepObject(d.id), d.name ? 5 : 1, d.id, d.id.replace(/\s|^M(?=\d)/g, (m) => (m === "M" ? "Messier " : "")));
  STARS.forEach((s, i) => {
    if (s.name || (s.desig && s.mag < 4))
      add(starObject(i), s.name ? 5 - s.mag / 2 : 0, genitive(s.desig));
  });
  return out;
}

export function search(query: string, max = 8): SkyObject[] {
  const q = plain(query.trim());
  if (!q) return [];
  index ??= buildIndex();
  return index
    .map((e) => {
      const at = e.key.indexOf(q);
      if (at < 0) return null;
      const start = at === 0 ? 12 : /[|\s]/.test(e.key[at - 1]) ? 5 : 0;
      return { o: e.o, s: e.weight + start };
    })
    .filter((x): x is { o: SkyObject; s: number } => !!x)
    .sort((a, b) => b.s - a.s)
    .slice(0, max)
    .map((x) => x.o);
}

export const directionOf = (o: SkyObject, p: Place, t: Date): Vec =>
  o.v ?? bodyVector(o.id as BodyId, p, t).dir;

export const fovFor = (o: SkyObject): number =>
  o.kind === "constellation"
    ? Math.min(95, Math.max(36, CONSTELLATION_FIGURES[o.id].radius * 3.4))
    : o.kind === "asterism"
      ? Math.min(105, Math.max(36, ASTERISM_FIGURES[o.id].radius * 2.6))
      : o.id === "Moon" || o.id === "Sun" ? 16 : 45;

export interface Info {
  title: string;
  kind: string;
  where: string;
  up: boolean;
  text: string;
  facts: [string, string][];
  /** When it is best placed in the dark hours, if it is not now. */
  best?: Date;
  body?: BodyId;
}

const HOUR = 3_600_000;

/** Details for the info card. */
export function describe(
  o: SkyObject, p: Place, t: Date, f: Format, night: Night, site: SkyQuality,
): Info {
  const v = directionOf(o, p, t);
  const at: AltAz = altAzOf(v, p, t);
  const up = at.alt > 0;
  const body = o.kind === "body" ? (o.id as BodyId) : undefined;
  const facts: [string, string][] = [];
  let text = "";
  let mag: number | null = null;
  let rs: RiseSet | null = null;
  try {
    rs = riseSet(body ?? v, p, t);
  } catch {
    // Some directions never cross the meridian cleanly at the poles.
  }
  if (body) {
    const { dist } = bodyVector(body, p, t);
    if (body !== "Sun") mag = magnitudeOf(body, t);
    if (body === "Moon") {
      facts.push(["Phase", phaseName(moonAge(t))], ["Lit", `${Math.round(moonLit(t) * 100)}%`]);
      text = "";
    } else text = PLANET_NOTES[body] ?? "";
    facts.push(["Distance", distance(auToKm(dist), f)], ["Light takes", lightTime(dist)]);
    if (body === "Saturn")
      facts.push(["Ring tilt", `${Math.abs(A.Illumination(A.Body.Saturn, t).ring_tilt ?? 0).toFixed(0)}°`]);
  } else if (o.kind === "star") {
    const s = STARS[+o.id];
    mag = s.mag;
    if (s.name && s.desig) facts.push(["Also called", genitive(s.desig)]);
    facts.push(["Colour", s.bv < 0 ? "Blue-white" : s.bv < 0.4 ? "White" : s.bv < 0.9 ? "Yellow" : s.bv < 1.35 ? "Orange" : "Red-orange"]);
  } else if (o.kind === "deep") {
    const d = DEEP_SKY_OBJECTS.find((x) => x.id === o.id)!;
    mag = d.mag;
    text = DEEP_SKY[d.id]?.text ?? "";
    facts.push(["Apparent size", d.size >= 60 ? `${(d.size / 60).toFixed(1)}°` : `${d.size}′`]);
  } else if (o.kind === "constellation") text = CONSTELLATIONS[o.id]?.text ?? "";
  else text = ASTERISMS[o.id]?.text ?? "";
  if (mag !== null) facts.unshift(["Magnitude", signed(mag)]);
  if (rs) {
    if (!rs.set && !rs.rise)
      facts.push(["Rises and sets", up ? "Always up here" : "Never up here"]);
    else {
      if (rs.rise && !up) facts.push(["Rises", clock(rs.rise, f)]);
      if (rs.set && up) facts.push(["Sets", clock(rs.set, f)]);
    }
  }
  if (body !== "Sun" && mag !== null && up) {
    const sun = bodyAltAz("Sun", p, t).alt;
    const limit = limitingMagnitude(site, sun, bodyAltAz("Moon", p, t).alt, body === "Moon" ? 0 : moonLit(t));
    const dim = mag + extinction(at.alt);
    facts.push(["To see it", dim < limit ? "Just your eyes" : dim < limit + 3.5 ? "Binoculars" : dim < limit + 6 ? "A telescope" : "Too faint now"]);
  }
  return {
    title: o.name, kind: o.note, up, text, facts, body,
    where: up ? where(at) : "Below the horizon right now.",
    best: body === "Sun" ? undefined : bestTime(o, p, t, night, at.alt),
  };
}

function bestTime(o: SkyObject, p: Place, t: Date, n: Night, alt: number): Date | undefined {
  if (alt > 20) return undefined;
  const from = +(n.nautical ?? n.start), to = +(n.nauticalEnd ?? n.end);
  let best: Date | undefined, top = Math.max(8, alt + 8);
  for (let x = Math.max(from, +t); x <= to; x += HOUR / 4) {
    const d = new Date(x);
    const a = altAzOf(directionOf(o, p, d), p, d).alt;
    if (a > 30) return d;
    if (a > top) (top = a), (best = d);
  }
  return best;
}
