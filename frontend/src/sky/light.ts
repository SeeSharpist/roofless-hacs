// The colour of the sky by the Sun's altitude. Shared by the sky itself and
// the night ribbon, so the ribbon shows the real colours of the evening.
export type Rgb = [number, number, number];
interface Key {
  sun: number;
  zenith: Rgb;
  horizon: Rgb;
  glow: Rgb;
}
const hex = (s: string): Rgb =>
  [0, 2, 4].map((i) => parseInt(s.slice(i, i + 2), 16) / 255) as Rgb;
const KEYS: Key[] = (
  [
    [-18, "02040b", "0a1120", "000000"],
    [-13, "040819", "121d38", "16162c"],
    [-9, "081231", "20345f", "4a3a56"],
    [-6, "102251", "3b5286", "b06a5c"],
    [-3, "21427e", "7384ac", "f0966a"],
    [0, "3563a6", "a9b0c4", "ffb070"],
    [6, "3f7cc4", "b4cfe6", "ffe2b0"],
    [25, "2c6cc2", "a3c9ec", "fff4dc"],
  ] as [number, string, string, string][]
).map(([sun, z, h, g]) => ({ sun, zenith: hex(z), horizon: hex(h), glow: hex(g) }));

const mix = (a: Rgb, b: Rgb, t: number) =>
  a.map((x, i) => x + (b[i] - x) * t) as Rgb;

export function skyLight(sun: number): Omit<Key, "sun"> {
  if (sun <= KEYS[0].sun) return KEYS[0];
  for (let i = 1; i < KEYS.length; i++) {
    const a = KEYS[i - 1], b = KEYS[i];
    if (sun <= b.sun) {
      const t = (sun - a.sun) / (b.sun - a.sun);
      return {
        zenith: mix(a.zenith, b.zenith, t),
        horizon: mix(a.horizon, b.horizon, t),
        glow: mix(a.glow, b.glow, t),
      };
    }
  }
  return KEYS[KEYS.length - 1];
}
export const css = (c: Rgb, a = 1) =>
  `rgba(${c.map((x) => Math.round(x * 255)).join(",")},${a})`;

/** Rough star colour from B-V. */
export function starColor(bv: number): Rgb {
  const stops: [number, Rgb][] = [
    [-0.35, hex("9fbcff")], [0, hex("cddcff")], [0.35, hex("f7f6ff")],
    [0.65, hex("fff1dc")], [1, hex("ffd9a8")], [1.6, hex("ffb37a")],
    [2.1, hex("ff945c")],
  ];
  for (let i = 1; i < stops.length; i++)
    if (bv <= stops[i][0]) {
      const [a, x] = stops[i - 1], [b, y] = stops[i];
      return mix(x, y, Math.max(0, (bv - a) / (b - a)));
    }
  return stops[stops.length - 1][1];
}
