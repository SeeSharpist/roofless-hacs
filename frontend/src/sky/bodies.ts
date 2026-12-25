// Paints the Sun, Moon and planets as lit spheres, turned and shaded the way
// they really are at that moment: phase, libration, ring tilt and all.
import {
  astro as A, applyInverse, bodyVector, cross, dot, horizonMatrix, norm,
  type BodyId, type Place, type Vec,
} from "../astro/sky.ts";
import { jupiterMoons, type JovianMoon } from "../astro/jupiter.ts";

/** Smooth noise on a sphere, enough for soft mottling. */
function noise(v: Vec, f: number, seed = 0): number {
  const x = v[0] * f + seed, y = v[1] * f + seed * 1.7, z = v[2] * f - seed;
  return (
    Math.sin(x * 1.7 + 1.3 * Math.sin(y * 1.1 + z)) +
    Math.sin(y * 2.1 + 1.7 * Math.sin(z * 1.3 - x)) +
    Math.sin(z * 1.9 + 1.1 * Math.sin(x * 1.5 + y))
  ) / 6 + 0.5;
}
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const ball = (lon: number, lat: number): Vec => {
  const a = (lon * Math.PI) / 180, b = (lat * Math.PI) / 180;
  return [Math.cos(b) * Math.cos(a), Math.cos(b) * Math.sin(a), Math.sin(b)];
};

// --- The Moon's face ----------------------------------------------------------
// Real positions of the main seas and ray craters: longitude, latitude, radius.
const SEAS = [
  [-16, 33, 18], [17, 28, 11], [31, 8, 13], [25, 2, 7], [59, 17, 7.5], [51, -8, 10],
  [54, -2, 7], [35, -15, 6], [-16, -21, 11], [-8, -14, 6], [-39, -24, 7], [-23, -10, 7],
  [-31, 6, 8], [-52, 18, 14], [-58, 32, 11], [-50, 2, 12], [-44, 44, 10], [-60, 8, 8],
  [4, 13, 4], [1, 2, 4], [-31.5, 45, 4], [-45, 57, 5], [-30, 59, 4.5], [-15, 58, 4.5],
  [0, 57, 4.5], [14, 56, 4.5], [28, 55, 4], [-68, -5, 3.5],
].map(([lon, lat, r]) => ({ v: ball(lon, lat), r: (r * Math.PI) / 180 }));
const RAYS = [
  [-11.2, -43.3, 26, 1], [-20, 9.6, 9, 0.7], [-38, 8.1, 7, 0.6], [-47.5, 23.7, 5, 0.9],
  [61, -8.9, 4, 0.4], [39, 16, 5, 0.6],
].map(([lon, lat, r, s]) => ({ v: ball(lon, lat), r: (r * Math.PI) / 180, s }));

const MW = 512, MH = 256;
let moonMap: { albedo: Float32Array; height: Float32Array } | null = null;
function makeMoon() {
  const albedo = new Float32Array(MW * MH), height = new Float32Array(MW * MH);
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const pits = Array.from({ length: 520 }, () => {
    const z = rnd() * 2 - 1, a = rnd() * 6.283, c = Math.sqrt(1 - z * z);
    const south = z < 0 ? 1 : 0.7;
    return {
      v: [c * Math.cos(a), c * Math.sin(a), z] as Vec,
      r: (0.012 + 0.055 * rnd() ** 4) * south,
    };
  });
  for (let y = 0; y < MH; y++)
    for (let x = 0; x < MW; x++) {
      const v = ball((x / MW) * 360 - 180, 90 - ((y + 0.5) / MH) * 180);
      const rough = (noise(v, 8) - 0.5) * 0.5 + (noise(v, 19, 2) - 0.5) * 0.3 + (noise(v, 41, 6) - 0.5) * 0.2;
      // Neighbouring seas flow into each other, with ragged shores.
      let pool = 0;
      for (const s of SEAS) {
        const d = Math.acos(Math.min(1, dot(v, s.v))) / s.r;
        if (d < 2) pool += Math.exp(-(d ** 4) * 0.75);
      }
      const sea = smooth(0.3, 0.72, pool + rough * 0.75);
      let a = 0.86 + (noise(v, 22, 3) - 0.5) * 0.16;
      a = a * (1 - sea) + (0.53 + (noise(v, 14, 5) - 0.5) * 0.14 - 0.05 * Math.min(1, pool - 0.7)) * sea;
      for (const s of RAYS) {
        const d = Math.acos(Math.min(1, dot(v, s.v)));
        if (d > s.r) continue;
        const e = norm(cross([0, 0, 1], s.v)), n = cross(s.v, e);
        const ang = Math.atan2(dot(v, n), dot(v, e));
        const streak = Math.max(0, Math.sin(ang * 9 + 2 * Math.sin(ang * 4))) ** 2;
        a += s.s * (1 - d / s.r) ** 1.6 * (0.1 + 0.2 * streak) + (d < 0.03 ? 0.14 : 0);
      }
      let h = 0;
      for (const p of pits) {
        const c = dot(v, p.v);
        if (c < 1 - p.r * p.r * 1.2) continue;
        const d = Math.acos(Math.min(1, c)) / p.r;
        h += p.r * (d < 0.85 ? -0.45 + 0.35 * d * d : Math.max(0, 1 - Math.abs(d - 1) * 3) * 0.35) * (1 - sea * 0.75);
      }
      albedo[y * MW + x] = Math.min(1, a);
      height[y * MW + x] = h;
    }
  return { albedo, height };
}

type Shade = (v: Vec, lon: number, lat: number) => Vec;
const MARS_DARK = [
  [69, 9, 9], [66, -3, 7], [0, -4, 7], [-40, -28, 14], [-20, -22, 11], [140, -22, 17],
  [165, -28, 14], [-150, -32, 14], [-88, -26, 6], [100, -20, 12], [20, -18, 10], [-30, 44, 11],
].map(([lon, lat, r]) => ({ v: ball(lon, lat), r: (r * Math.PI) / 180 }));

const SHADES: Partial<Record<BodyId, Shade>> = {
  Mercury: (v) => {
    const n = 0.5 + 0.35 * noise(v, 8) + 0.15 * noise(v, 21, 2);
    return [0.72 * n + 0.12, 0.67 * n + 0.11, 0.61 * n + 0.1];
  },
  Venus: (v) => {
    const n = 0.94 + 0.06 * noise(v, 4);
    return [n, 0.94 * n, 0.8 * n];
  },
  Mars: (v, _lon, lat) => {
    let k = 0;
    for (const s of MARS_DARK) {
      const d = Math.acos(Math.min(1, dot(v, s.v)));
      k = Math.max(k, 1 - smooth(s.r * 0.5, s.r * 1.25, d + (noise(v, 12) - 0.5) * 0.12));
    }
    const n = 0.9 + 0.2 * (noise(v, 6, 4) - 0.5);
    const cap = Math.max(smooth(80, 84, lat), smooth(82, 85, -lat));
    const c: Vec = [0.88 * n - 0.36 * k, 0.52 * n - 0.2 * k, 0.31 * n - 0.08 * k];
    return c.map((x) => x + (0.95 - x) * cap) as Vec;
  },
  Jupiter: (v, lon, lat) => {
    const w = lat + (noise(v, 9) - 0.5) * 3 + Math.sin(lon * 0.21) * 0.5;
    const belt = (a: number, b: number) => smooth(a - 1.5, a + 1.5, w) * (1 - smooth(b - 1.5, b + 1.5, w));
    const k = 0.9 * belt(8, 17) + belt(-19, -8) + 0.4 * belt(25, 30) + 0.4 * belt(-36, -30) + 0.5 * smooth(42, 60, Math.abs(w));
    const n = 0.97 + 0.08 * (noise(v, 17, 2) - 0.5);
    return [(0.95 - 0.2 * k) * n, (0.88 - 0.31 * k) * n, (0.75 - 0.36 * k) * n];
  },
  Saturn: (_v, _lon, lat) => {
    const k = 0.5 + 0.5 * Math.sin(lat * 0.24 + 0.8) + 0.2 * Math.sin(lat * 0.6);
    return [0.95 - 0.06 * k, 0.85 - 0.1 * k, 0.62 - 0.12 * k];
  },
  Uranus: () => [0.66, 0.87, 0.89],
  Neptune: (v) => [0.42 + 0.05 * noise(v, 5), 0.6, 0.93],
};

export interface Basis {
  right: Vec;
  up: Vec;
}
/** Screen axes at a body with the zenith up, as seen by eye. */
export function uprightBasis(dir: Vec, p: Place, t: Date): Basis {
  const z = applyInverse(horizonMatrix(p, t), [0, 0, 1]);
  const k = dot(z, dir);
  const up = norm([z[0] - k * dir[0], z[1] - k * dir[1], z[2] - k * dir[2]]);
  return { right: cross(dir, up), up };
}

const vec = (v: A.Vector): Vec => [v.x, v.y, v.z];
const minus = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];

/** How far the drawing reaches, in planet radii. */
export const reach = (id: BodyId) => (id === "Saturn" ? 2.35 : 1.04);

/** Paint a body into a square image `size` pixels wide. */
export function paintBody(
  id: BodyId, p: Place, t: Date, size: number, basis?: Basis,
): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const { dir } = bodyVector(id, p, t);
  const { right, up } = basis ?? uprightBasis(dir, p, t);
  const toward: Vec = [-dir[0], -dir[1], -dir[2]];
  const body = A.Body[id];
  const sun = id === "Sun"
    ? toward
    : norm(minus(vec(A.GeoVector(A.Body.Sun, t, false)), vec(A.GeoVector(body, t, false))));
  const axis = A.RotationAxis(body, t);
  const n = norm(vec(axis.north));
  const ra = (axis.ra * 15 * Math.PI) / 180, w = (axis.spin * Math.PI) / 180;
  const node: Vec = [-Math.sin(ra), Math.cos(ra), 0];
  const side = cross(n, node);
  const prime: Vec = [0, 1, 2].map((i) => node[i] * Math.cos(w) + side[i] * Math.sin(w)) as Vec;
  const east = cross(n, prime);

  const img = ctx.createImageData(size, size);
  const out = img.data;
  const span = reach(id);
  const edge = (2 * span) / size;
  const shade = SHADES[id];
  if (id === "Moon") moonMap ??= makeMoon();
  const map = moonMap;
  const tn = dot(toward, n);
  // Relief only shows in slanting light, so it fades out towards full.
  const relief = 0.9 * (1 - smooth(0.75, 0.99, dot(sun, toward)));

  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) {
      const x = ((i + 0.5) / size * 2 - 1) * span, y = (1 - (j + 0.5) / size * 2) * span;
      const r = Math.hypot(x, y);
      let red = 0, green = 0, blue = 0, alpha = 0, depth = -9;
      if (r < 1 + edge) {
        const cover = Math.min(1, Math.max(0, (1 - r) / edge + 0.5));
        const q = Math.min(r, 0.9999) / (r || 1);
        const z = Math.sqrt(1 - Math.min(r, 0.9999) ** 2);
        depth = z;
        const v: Vec = [0, 1, 2].map((k) => right[k] * x * q + up[k] * y * q + toward[k] * z) as Vec;
        if (id === "Sun") {
          const l = 0.55 + 0.45 * z;
          [red, green, blue] = [1.05 * l + 0.1, 0.98 * l + 0.05, 0.86 * l];
        } else {
          const b: Vec = [dot(v, prime), dot(v, east), dot(v, n)];
          const lat = Math.asin(Math.max(-1, Math.min(1, b[2])));
          const lon = Math.atan2(b[1], b[0]);
          let lam = dot(v, sun);
          let c: Vec;
          if (id === "Moon" && map) {
            const mx = ((lon / (2 * Math.PI) + 0.5) * MW) % MW, my = (0.5 - lat / Math.PI) * MH;
            const ix = Math.floor(mx), iy = Math.min(MH - 2, Math.max(1, Math.floor(my)));
            const g = map.height, row = iy * MW;
            const hx = (g[row + ((ix + 1) % MW)] - g[row + ((ix + MW - 1) % MW)]) * MW / 12.57;
            const hy = (g[row - MW + ix] - g[row + MW + ix]) * MH / 6.28;
            const eLon: Vec = norm(cross(n, v)), eLat = cross(v, eLon);
            lam -= (hx * dot(eLon, sun) + hy * dot(eLat, sun)) * relief * smooth(0, 0.35, z);
            const fx = mx - ix, fy = Math.min(1, Math.max(0, my - iy));
            const at = (a: number, d: number) => map.albedo[Math.min(MH - 1, iy + d) * MW + ((ix + a) % MW)];
            const a = (at(0, 0) * (1 - fx) + at(1, 0) * fx) * (1 - fy) + (at(0, 1) * (1 - fx) + at(1, 1) * fx) * fy;
            c = [a, a * 0.985, a * 0.945];
          } else c = shade ? shade(b, (lon * 180) / Math.PI, (lat * 180) / Math.PI) : [1, 1, 1];
          // The Moon has no limb darkening to speak of; gas giants do.
          const l = id === "Moon" || id === "Mercury"
            ? smooth(-0.02, 0.2, lam) * (0.8 + 0.2 * Math.max(0, lam))
            : smooth(-0.04, 0.12, lam) * (0.3 + 0.7 * Math.max(0, lam) ** 0.6);
          const night = id === "Moon" ? 0.045 : 0.012;
          red = c[0] * l + night * 0.8;
          green = c[1] * l + night * 0.95;
          blue = c[2] * l + night * 1.25;
        }
        alpha = cover;
      }
      if (id === "Saturn" && Math.abs(tn) > 0.004) {
        const z = -(x * dot(right, n) + y * dot(up, n)) / tn;
        const rr = Math.hypot(x, y, z);
        if (rr > 1.24 && rr < 2.27 && (z > depth || alpha < 1)) {
          const k = rr < 1.53 ? 0.22 : rr < 1.95 ? 0.92 - 0.12 * Math.sin(rr * 60) * 0.5
            : rr < 2.03 ? 0.05 : 0.68;
          // The planet's shadow across the rings behind it.
          const point: Vec = [0, 1, 2].map((m) => right[m] * x + up[m] * y + toward[m] * z) as Vec;
          const along = dot(point, sun);
          const miss = Math.sqrt(Math.max(0, rr * rr - along * along));
          const lit = along < 0 && miss < 1 ? 0.08 : 1;
          const a = z > depth ? k : k * (1 - alpha);
          red = red * alpha * (1 - a) + 0.93 * lit * a;
          green = green * alpha * (1 - a) + 0.86 * lit * a;
          blue = blue * alpha * (1 - a) + 0.72 * lit * a;
          alpha = alpha + a * (1 - alpha);
          red /= alpha || 1; green /= alpha || 1; blue /= alpha || 1;
        }
      }
      const o = (j * size + i) * 4;
      out[o] = red * 255; out[o + 1] = green * 255; out[o + 2] = blue * 255; out[o + 3] = alpha * 255;
    }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

/** Jupiter's moons in screen axes, in Jupiter radii. */
export function moonsOnScreen(p: Place, t: Date): (JovianMoon & { sx: number; sy: number })[] {
  const { dir } = bodyVector("Jupiter", p, t);
  const { right, up } = uprightBasis(dir, p, t);
  return jupiterMoons(t).map((m) => ({ ...m, sx: dot(m.v, right), sy: dot(m.v, up) }));
}

export const BODY_COLOR: Record<BodyId, string> = {
  Sun: "255,240,205", Moon: "236,240,250", Mercury: "226,214,200",
  Venus: "255,250,232", Mars: "255,164,116", Jupiter: "255,236,206",
  Saturn: "250,226,170", Uranus: "176,232,236", Neptune: "138,172,255",
};
