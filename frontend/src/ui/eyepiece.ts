// The view through a telescope: the body as it really looks at that moment.
import type { BodyId, Place } from "../astro/sky.ts";
import { moonsOnScreen, paintBody, reach } from "../sky/bodies.ts";

/** Fraction of the eyepiece's radius each body fills. */
const FILL: Partial<Record<BodyId, number>> = {
  Moon: 0.86, Sun: 0.8, Jupiter: 0.085, Saturn: 0.34, Venus: 0.4, Mars: 0.4,
  Mercury: 0.3, Uranus: 0.2, Neptune: 0.16,
};

export function drawEyepiece(c: HTMLCanvasElement, id: BodyId, p: Place, t: Date) {
  const css = c.clientWidth || 132;
  const dpr = Math.min(2, devicePixelRatio || 1);
  const size = Math.round(css * dpr);
  c.width = c.height = size;
  const g = c.getContext("2d")!;
  const mid = size / 2;
  const back = g.createRadialGradient(mid, mid, 0, mid, mid, mid);
  back.addColorStop(0, "#0a0f20");
  back.addColorStop(1, "#02030a");
  g.fillStyle = back;
  g.fillRect(0, 0, size, size);
  const r = mid * (FILL[id] ?? 0.3);
  const half = r * reach(id);
  const img = paintBody(id, p, t, Math.ceil(half * 2 * (id === "Jupiter" ? 2 : 1)));
  if (id === "Jupiter") {
    // Fit the farthest moon tonight, at most 26 radii out.
    const moons = moonsOnScreen(p, t);
    const far = Math.max(9, ...moons.map((m) => Math.hypot(m.sx, m.sy)));
    const k = Math.min(r * 1.35, (mid * 0.84) / far);
    const h = k * reach(id);
    const taken: [number, number][] = [];
    const draw = (front: boolean) => {
      for (const m of moons) {
        if (m.hidden || m.z < 0 !== front) continue;
        const x = mid + m.sx * k, y = mid - m.sy * k;
        g.fillStyle = "#fff6e6";
        g.beginPath();
        g.arc(x, y, 1.5 * dpr, 0, 7);
        g.fill();
        g.font = `500 ${9.5 * dpr}px Geist, system-ui, sans-serif`;
        g.fillStyle = "rgba(226,232,250,.75)";
        g.textAlign = "center";
        const [lx, ly] = [x + 10 * dpr, y + 3.5 * dpr];
        if (taken.some(([a, b]) => Math.hypot(a - lx, b - ly) < 10 * dpr)) continue;
        taken.push([lx, ly]);
        g.fillText(m.name[0], lx, ly);
      }
    };
    draw(false);
    g.drawImage(img, mid - h, mid - h, h * 2, h * 2);
    draw(true);
  } else g.drawImage(img, mid - half, mid - half, half * 2, half * 2);
  // Glass: a soft reflection along the upper edge.
  const shine = g.createLinearGradient(0, 0, size * 0.7, size);
  shine.addColorStop(0, "rgba(255,255,255,.2)");
  shine.addColorStop(0.35, "rgba(255,255,255,0)");
  g.fillStyle = shine;
  g.fillRect(0, 0, size, size);
}
