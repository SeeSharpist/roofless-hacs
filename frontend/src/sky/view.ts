// Where the camera looks and how sky directions land on the screen.
// Stereographic projection: circles stay circles, and constellations keep
// their shape right out to the edge.
import {
  DEG, clamp, cross, dot, fromAltAz, mod, toAltAz, type AltAz, type Vec,
} from "../astro/sky.ts";

export interface Inset {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

export const MIN_FOV = 4;
export const MAX_FOV = 170;

export class View {
  az = 180;
  alt = 28;
  /** Field of view in degrees, across 1.45 times the short side. */
  fov = 110;
  width = 1;
  height = 1;
  /** Parts of the screen covered by panels; the view centres on the rest. */
  inset: Inset = { left: 0, right: 0, top: 0, bottom: 0 };

  f: Vec = [1, 0, 0];
  r: Vec = [0, -1, 0];
  u: Vec = [0, 0, 1];
  scale = 1;
  cx = 0;
  cy = 0;

  update() {
    this.fov = clamp(this.fov, MIN_FOV, MAX_FOV);
    this.alt = clamp(this.alt, -30, 90);
    this.az = mod(this.az, 360);
    this.f = fromAltAz(this);
    const a = this.az * DEG, h = this.alt * DEG;
    this.u = [
      -Math.sin(h) * Math.cos(a), Math.sin(h) * Math.sin(a), Math.cos(h),
    ];
    this.r = cross(this.f, this.u);
    const { left, right, top, bottom } = this.inset;
    const w = Math.max(120, this.width - left - right);
    const g = Math.max(120, this.height - top - bottom);
    this.cx = left + w / 2;
    this.cy = top + g / 2;
    // Sized to the short side, so what the tour frames always fits.
    const across = Math.max(Math.min(w, g) * 1.45, Math.max(w, g) * 0.55);
    this.scale = across / (4 * Math.tan((this.fov * DEG) / 4));
  }

  /** Horizon-frame direction to pixels, or null when behind the camera. */
  project(h: Vec): [number, number] | null {
    const z = dot(h, this.f);
    if (z < -0.75) return null;
    const k = (2 * this.scale) / (1 + z);
    return [this.cx + dot(h, this.r) * k, this.cy - dot(h, this.u) * k];
  }

  /** Pixels back to a direction. */
  unproject(x: number, y: number): Vec {
    const X = (x - this.cx) / (2 * this.scale);
    const Y = (this.cy - y) / (2 * this.scale);
    const q = X * X + Y * Y;
    const k = 2 / (1 + q), z = (1 - q) / (1 + q);
    return [0, 1, 2].map(
      (i) => this.r[i] * X * k + this.u[i] * Y * k + this.f[i] * z,
    ) as Vec;
  }

  /** Pixels per degree at the centre. */
  get perDegree() {
    return this.scale * DEG;
  }

  pan(dx: number, dy: number) {
    const d = 1 / this.perDegree;
    this.az -= (dx * d) / Math.max(0.2, Math.cos(this.alt * DEG));
    this.alt += dy * d;
    this.update();
  }

  /** Zoom by a factor, keeping the sky under (x, y) in place. */
  zoom(factor: number, x = this.cx, y = this.cy) {
    const before = toAltAz(this.unproject(x, y));
    this.fov *= factor;
    this.update();
    if (Math.abs(before.alt) > 80 || this.fov >= MAX_FOV) return;
    const after = toAltAz(this.unproject(x, y));
    this.az += mod(before.az - after.az + 180, 360) - 180;
    this.alt += before.alt - after.alt;
    this.update();
  }

  look(at: AltAz, fov = this.fov) {
    this.az = at.az;
    this.alt = at.alt;
    this.fov = fov;
    this.update();
  }
}
