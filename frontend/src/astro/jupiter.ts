// The four large moons, as Galileo saw them.
import { astro as A, norm, type Vec } from "./sky.ts";

export interface JovianMoon {
  name: string;
  /** Offsets in Jupiter radii: east and north on the sky, away from us. */
  x: number;
  y: number;
  z: number;
  /** The same offset as a J2000 vector. */
  v: Vec;
  hidden: boolean;
}
/** Where Jupiter's four large moons appear. */
export function jupiterMoons(t: Date): JovianMoon[] {
  const geo = A.GeoVector(A.Body.Jupiter, t, true);
  const len = Math.hypot(geo.x, geo.y, geo.z);
  const toward: Vec = [geo.x / len, geo.y / len, geo.z / len];
  // Moon positions as they were when the light left.
  const m = A.JupiterMoons(A.MakeTime(t).AddDays(-len / A.C_AUDAY));
  const east = norm([-toward[1], toward[0], 0]);
  const north: Vec = [
    toward[1] * east[2] - toward[2] * east[1],
    toward[2] * east[0] - toward[0] * east[2],
    toward[0] * east[1] - toward[1] * east[0],
  ];
  const R = 71_492 / 149_597_870.7;
  return (
    [["Io", m.io], ["Europa", m.europa], ["Ganymede", m.ganymede], ["Callisto", m.callisto]] as const
  ).map(([name, s]) => {
    const d = (v: Vec) => (s.x * v[0] + s.y * v[1] + s.z * v[2]) / R;
    const x = d(east), y = d(north), z = d(toward);
    return { name, x, y, z, v: [s.x / R, s.y / R, s.z / R], hidden: z > 0 && Math.hypot(x, y) < 1 };
  });
}

