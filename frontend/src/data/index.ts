// Unpacks the generated catalogues. See scripts/build-data.mjs.
import starData from "./stars.json";
import figureData from "./figures.json";
import deepData from "./deepsky.json";
import { radec, norm, type Vec } from "../astro/sky.ts";

export interface Star {
  i: number;
  v: Vec;
  mag: number;
  bv: number;
  name: string;
  /** Bayer or Flamsteed designation, such as "α CMa". */
  desig: string;
}

const bin = atob(starData.packed);
const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
const view = new DataView(bytes.buffer);

export const STARS: Star[] = Array.from({ length: starData.count }, (_, i) => ({
  i,
  v: radec(
    (view.getUint16(i * 6, true) / 65536) * 360,
    (view.getInt16(i * 6 + 2, true) / 32767) * 90,
  ),
  mag: view.getUint8(i * 6 + 4) * 0.04 - 2,
  bv: view.getUint8(i * 6 + 5) / 100 - 0.5,
  name: "",
  desig: "",
}));
for (const [i, name, desig] of starData.names as [number, string, string][]) {
  STARS[i].name = name;
  STARS[i].desig = desig;
}
export const starByName = (name: string) => STARS.find((s) => s.name === name);

export type Lines = Vec[][];
export interface Figure {
  id: string;
  name: string;
  /** Plain-English meaning, for constellations. */
  english: string;
  genitive: string;
  rank: number;
  center: Vec;
  /** Largest angle from the centre to any of its stars, degrees. */
  radius: number;
  lines: Lines;
}

interface RawFigure {
  name: string;
  en?: string;
  gen?: string;
  rank?: number;
  at?: number[];
  lines: number[][][];
}
function figure(id: string, f: RawFigure): Figure {
  const lines = f.lines.map((l) => l.map(([ra, dec]) => radec(ra, dec)));
  const all = lines.flat();
  const sum = all.reduce<Vec>(
    (a, v) => [a[0] + v[0], a[1] + v[1], a[2] + v[2]], [0, 0, 0],
  );
  const center = all.length ? norm(sum) : radec(f.at![0], f.at![1]);
  const radius = Math.max(
    3,
    ...all.map((v) =>
      (Math.acos(
        Math.min(1, v[0] * center[0] + v[1] * center[1] + v[2] * center[2]),
      ) * 180) / Math.PI,
    ),
  );
  return {
    id, name: f.name, english: f.en ?? "", genitive: f.gen ?? "",
    rank: f.rank ?? 1, center, radius, lines,
  };
}
const figures = (o: object) =>
  Object.fromEntries(
    Object.entries(o as Record<string, RawFigure>).map(([k, f]) => [
      k, figure(k, f),
    ]),
  );
export const CONSTELLATION_FIGURES: Record<string, Figure> = figures(
  figureData.constellations,
);
export const ASTERISM_FIGURES: Record<string, Figure> = figures(
  figureData.asterisms,
);

export interface DeepSky {
  id: string;
  name: string;
  type: string;
  mag: number;
  /** Longest side in arcminutes. */
  size: number;
  v: Vec;
}
export const DEEP_SKY_OBJECTS: DeepSky[] = (
  deepData as [string, string, string, number, number, number, number][]
).map(([id, name, type, mag, size, ra, dec]) => ({
  id, name, type, mag, size, v: radec(ra, dec),
}));
export const DEEP_TYPES: Record<string, string> = {
  oc: "Open cluster", gc: "Globular cluster", s: "Spiral galaxy",
  s0: "Lenticular galaxy", e: "Elliptical galaxy", i: "Irregular galaxy",
  sd: "Dwarf galaxy", en: "Emission nebula", sfr: "Star-forming region",
  bn: "Bright nebula", rn: "Reflection nebula", pn: "Planetary nebula",
  snr: "Supernova remnant", pos: "Star cloud",
};
