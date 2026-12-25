// The live sky: owns the canvases, the clock, the camera and the pointer.
import {
  BODIES, DAY, DEG, HOUR, altAzOf, angularRadius, apply, bodyVector, clamp,
  constellationAt, angleDiff, applyInverse, fromAltAz, horizonMatrix,
  limitingMagnitude, magnitudeOf, moonLit, norm, separation, toAltAz,
  type AltAz, type BodyId, type Mat, type Place, type SkyQuality, type Vec,
} from "../astro/sky.ts";
import {
  ASTERISM_FIGURES, CONSTELLATION_FIGURES, DEEP_SKY_OBJECTS, STARS,
  type Figure,
} from "../data/index.ts";
import { BODY_COLOR, paintBody, reach } from "./bodies.ts";
import { SkyGl } from "./gl.ts";
import { css, skyLight, starColor } from "./light.ts";
import {
  bodyObject, constellationObject, deepObject, directionOf, starObject,
  type SkyObject,
} from "./objects.ts";
import { View } from "./view.ts";

export interface Layers {
  figures: boolean;
  names: boolean;
  starNames: boolean;
  deepSky: boolean;
  milkyWay: boolean;
  ground: boolean;
  atmosphere: boolean;
  grid: boolean;
}
export const DEFAULT_LAYERS: Layers = {
  figures: true, names: true, starNames: true, deepSky: true, milkyWay: true,
  ground: true, atmosphere: true, grid: false,
};

export interface Focus {
  constellations?: string[];
  asterism?: string;
  /** Point the arrow at this. */
  pointer?: Vec | BodyId;
  radiant?: Vec;
}

export interface FlyTo {
  target?: Vec | BodyId;
  at?: AltAz;
  fov?: number;
  time?: Date;
  place?: Place;
  /** Milliseconds; worked out from the distance when left out. */
  duration?: number;
}

interface Flight {
  start: number;
  duration: number;
  az: number;
  alt: number;
  fov: number;
  time: number;
  place: Place;
  to: { target?: Vec | BodyId; at?: AltAz; fov: number; time: number; place: Place };
  arc: number;
  done: () => void;
}

export interface EngineEvents {
  select(o: SkyObject | null): void;
  /** Time or view moved; called at most a few times a second. */
  tick(): void;
  /** The device cannot keep up: drop costly effects. */
  slow(): void;
  /** Someone or something else took over from the direction being followed. */
  released(): void;
}

const FONT = '"Geist", system-ui, sans-serif';
const PINK = "255,190,190";
const ease = (x: number) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2);

export class SkyEngine {
  readonly view = new View();
  layers: Layers = { ...DEFAULT_LAYERS };
  site: SkyQuality = "suburb";
  /** Simulated ms. */
  time = Date.now();
  /** Simulated seconds per second when not live. 0 holds still. */
  rate = 0;
  live = true;
  /** Twinkle and drift on; off for dashboard cards and reduced motion. */
  lively = true;
  interactive = true;
  selected: SkyObject | null = null;

  private glCanvas = document.createElement("canvas");
  private canvas = document.createElement("canvas");
  private ctx = this.canvas.getContext("2d")!;
  private gl: SkyGl | null;
  private raf = 0;
  private dirty = true;
  private lastFrame = 0;
  private lastTick = 0;
  private flight: Flight | null = null;
  private focus: Focus = {};
  private focusAt = 0;
  private spin = { x: 0, y: 0 };
  private lead: (() => AltAz | null) | null = null;
  private dpr = 1;
  private dprCap = 2;
  private slowFrames = 0;
  private resizer: ResizeObserver;
  private labels: [number, number, number, number][] = [];
  private bodies: { id: BodyId; v: Vec; h: Vec; mag: number; radius: number }[] = [];
  private bodiesAt = "";
  private images = new Map<BodyId, { img: HTMLCanvasElement; t: number; size: number; at: number }>();
  private meteors: { from: Vec; to: Vec; start: number; life: number }[] = [];
  private matrix: Mat = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  private limit = 5;
  private reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

  constructor(
    private host: HTMLElement,
    public place: Place,
    private events: Partial<EngineEvents> = {},
  ) {
    for (const c of [this.glCanvas, this.canvas]) {
      c.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block";
      host.append(c);
    }
    this.canvas.style.touchAction = "none";
    this.gl = SkyGl.create(this.glCanvas, () => this.redraw());
    if (!this.gl) this.glCanvas.remove();
    this.resizer = new ResizeObserver(() => this.resize());
    this.resizer.observe(host);
    this.resize();
    this.listen();
  }

  // --- Life ---------------------------------------------------------------------

  start() {
    if (this.raf) return;
    this.lastFrame = performance.now();
    const loop = (now: number) => {
      this.raf = requestAnimationFrame(loop);
      this.frame(now);
    };
    this.raf = requestAnimationFrame(loop);
  }
  stop() {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }
  dispose() {
    this.stop();
    this.resizer.disconnect();
    this.gl?.dispose();
    this.glCanvas.remove();
    this.canvas.remove();
  }
  redraw() {
    this.dirty = true;
  }

  private resize() {
    const r = this.host.getBoundingClientRect();
    if (!r.width || !r.height) return;
    this.dpr = Math.min(devicePixelRatio || 1, this.dprCap);
    this.view.width = r.width;
    this.view.height = r.height;
    for (const c of [this.glCanvas, this.canvas]) {
      c.width = Math.round(r.width * this.dpr);
      c.height = Math.round(r.height * this.dpr);
    }
    this.view.update();
    this.dirty = true;
    this.draw(performance.now());
  }

  private frame(now: number) {
    const dt = Math.min(200, now - this.lastFrame);
    const lead = this.flight ? null : (this.lead?.() ?? null);
    const off = lead ? separation(fromAltAz(this.view), fromAltAz(lead)) : 0;
    const moving = !!this.flight || off > 0.05 || Math.hypot(this.spin.x, this.spin.y) > 0.02 ||
      (!this.live && this.rate !== 0) || this.meteors.length > 0 || !!this.focus.radiant ||
      now - this.focusAt < 1800;
    const twinkle = this.lively && !this.reduced;
    // Full speed while something moves, half speed for twinkling, else rest.
    if (!moving && !this.dirty) {
      if (dt < (twinkle ? 32 : this.live ? 5000 : 1e9)) return;
    }
    this.lastFrame = now;
    if (moving && dt > 45) {
      if (++this.slowFrames > 40) {
        this.slowFrames = 0;
        if (this.dprCap > 1) {
          this.dprCap = this.dprCap > 1.5 ? 1.5 : 1;
          this.resize();
        }
        this.events.slow?.();
      }
    } else if (moving) this.slowFrames = Math.max(0, this.slowFrames - 1);

    if (this.flight) this.fly(now);
    else {
      if (this.live) this.time = Date.now();
      else this.time += dt * this.rate;
      if (lead && off > 0.05) {
        // Sensors are jumpy, so ease towards what they say.
        const k = 1 - Math.exp(-dt / 130), v = this.view;
        v.az += angleDiff(lead.az, v.az) * k;
        v.alt += (lead.alt - v.alt) * k;
        v.update();
      } else if (Math.hypot(this.spin.x, this.spin.y) > 0.02) {
        this.view.pan(this.spin.x * dt, this.spin.y * dt);
        const k = Math.exp(-dt / 220);
        this.spin.x *= k;
        this.spin.y *= k;
      }
    }
    this.dirty = false;
    this.draw(now);
    if (now - this.lastTick > 200) {
      this.lastTick = now;
      this.events.tick?.();
    }
  }

  // --- Moving about -----------------------------------------------------------------

  get date() {
    return new Date(this.time);
  }
  setTime(t: Date | "live") {
    this.live = t === "live";
    if (this.live) this.rate = 0;
    this.time = t === "live" ? Date.now() : +t;
    this.dirty = true;
  }

  private aim(to: Flight["to"], p: Place, t: number): AltAz {
    if (to.at) return to.at;
    const d = new Date(t);
    const v = typeof to.target === "string" ? bodyVector(to.target, p, d).dir : to.target!;
    return altAzOf(v, p, d);
  }

  /** Glide to a target, a moment or another place. Resolves on arrival. */
  flyTo(f: FlyTo): Promise<void> {
    this.interrupt();
    this.spin = { x: 0, y: 0 };
    if (f.target || f.at) this.release();
    const v = this.view;
    const to = {
      target: f.target,
      at: f.target ? undefined : (f.at ?? { az: v.az, alt: v.alt }),
      fov: f.fov ?? v.fov,
      time: +(f.time ?? this.time),
      place: f.place ?? this.place,
    };
    const end = this.aim(to, to.place, to.time);
    const arc = separation(fromAltAz(v), fromAltAz(end));
    const moved = Math.abs(to.time - this.time);
    const duration = this.reduced ? 0 : f.duration ??
      clamp(700 + arc * 14 + (moved > 60_000 ? 900 + (moved / HOUR) * 160 : 0) + (f.place ? 900 : 0), 700, 4200);
    if (moved > 1000) {
      this.live = false;
      this.rate = 0;
    }
    return new Promise((done) => {
      const land = () => {
        this.flight = null;
        done();
      };
      if (!duration) {
        this.time = to.time;
        this.place = to.place;
        v.look(end, to.fov);
        this.dirty = true;
        land();
        return;
      }
      this.flight = {
        start: performance.now(), duration, az: v.az, alt: v.alt, fov: v.fov,
        time: this.time, place: this.place, to, arc, done: land,
      };
    });
  }

  private fly(now: number) {
    const f = this.flight!;
    const x = clamp((now - f.start) / f.duration, 0, 1);
    const e = ease(x);
    // Fast-forward whole days without spinning the sky for each one.
    const span = f.to.time - f.time;
    const turns = Math.trunc(span / DAY) * DAY;
    this.time = f.time + (e > 0.5 ? turns : 0) + (span - turns) * e;
    if (f.to.place !== f.place) {
      const a = f.place, b = f.to.place;
      this.place = {
        ...b,
        latitude: a.latitude + (b.latitude - a.latitude) * e,
        longitude: a.longitude + angleDiff(b.longitude, a.longitude) * e,
      };
      this.bodiesAt = "";
    }
    const end = this.aim(f.to, f.to.place, f.to.time);
    const v = this.view;
    v.az = f.az + angleDiff(end.az, f.az) * e;
    v.alt = f.alt + (end.alt - f.alt) * e;
    // Step back a little on long turns so the eye can follow.
    const out = 1 + Math.sin(Math.PI * e) * clamp((f.arc - 20) / 120, 0, 0.55);
    v.fov = Math.exp(Math.log(f.fov) + (Math.log(f.to.fov) - Math.log(f.fov)) * e) * out;
    v.update();
    if (x >= 1) {
      this.time = f.to.time;
      this.place = f.to.place;
      this.bodiesAt = "";
      f.done();
    }
  }
  /** Stop a glide where the camera is, but at its moment and place. */
  interrupt() {
    const f = this.flight;
    if (!f) return;
    this.time = f.to.time;
    this.place = f.to.place;
    this.bodiesAt = "";
    f.done();
  }

  /** Keep facing where `lead` says, until someone drags or a flight goes elsewhere. */
  follow(lead: () => AltAz | null) {
    this.spin = { x: 0, y: 0 };
    this.lead = lead;
  }
  release() {
    if (!this.lead) return;
    this.lead = null;
    this.events.released?.();
  }

  setFocus(f: Focus) {
    this.focus = f;
    this.focusAt = performance.now();
    this.meteors = [];
    this.dirty = true;
  }
  setInset(inset: View["inset"]) {
    this.view.inset = inset;
    this.view.update();
    this.dirty = true;
  }

  // --- Drawing -----------------------------------------------------------------------

  private updateBodies(p: Place, t: Date) {
    const key = `${Math.round(+t / 2000)}|${p.latitude.toFixed(2)}|${p.longitude.toFixed(2)}`;
    if (key !== this.bodiesAt) {
      this.bodiesAt = key;
      this.bodies = BODIES.map((id) => {
        const { dir, dist } = bodyVector(id, p, t);
        return { id, v: dir, h: dir, mag: magnitudeOf(id, t), radius: angularRadius(id, dist) };
      });
    }
    for (const b of this.bodies) b.h = apply(this.matrix, b.v);
  }

  private draw(now: number) {
    const { view, ctx, layers } = this;
    const t = this.date;
    this.matrix = horizonMatrix(this.place, t);
    this.updateBodies(this.place, t);
    const sun = this.bodies[0], moon = this.bodies[1];
    const sunAlt = Math.asin(clamp(sun.h[2], -1, 1)) / DEG;
    const moonAlt = Math.asin(clamp(moon.h[2], -1, 1)) / DEG;
    const lit = moonAlt > -2 ? moonLit(t) * clamp((moonAlt + 2) / 8, 0, 1) : 0;
    const air = layers.atmosphere;
    const light = air ? sunAlt : -30;
    // A planetarium is kinder than a real sky: moonlight dims it less.
    const base = limitingMagnitude(this.site, light) + 1 - (air ? lit * 0.5 : 0);
    this.limit = Math.min(6.6, base + clamp(Math.log2(90 / view.fov) * 0.7, -0.3, 2.2));
    const dark = clamp((-light - 9) / 7, 0, 1);

    if (this.gl)
      this.gl.draw(
        {
          view, matrix: this.matrix, sun: sun.h, sunAlt: light, moon: moon.h,
          moonGlow: air ? lit * dark : 0,
          milky: layers.milkyWay
            ? dark * (air ? 1 - lit * 0.45 : 1) * { city: 0.25, suburb: 0.8, rural: 1.3 }[this.site]
            : 0,
          ground: layers.ground, atmosphere: air ? 1 : 0.55,
          town: air ? { city: 1.5, suburb: 0.6, rural: 0.12 }[this.site] * dark : 0,
          limit: this.limit, seconds: now / 1000,
          twinkle: this.lively && !this.reduced && air,
        },
        this.dpr,
      );

    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, view.width, view.height);
    if (!this.gl) this.drawPlain(light);
    this.labels = [];
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    if (layers.grid) this.drawGrid();
    this.drawFigures(now);
    if (layers.deepSky) this.drawDeepSky();
    this.drawBodies();
    if (layers.ground) this.drawCompass();
    if (layers.starNames) this.drawStarNames();
    if (layers.names) this.drawFigureNames();
    if (this.focus.radiant && dark > 0.5) this.drawMeteors(now);
    if (this.selected) this.drawRing(now);
    if (this.focus.pointer) this.drawPointer(now);
  }

  /** Without WebGL: a flat gradient and round stars. */
  private drawPlain(sunAlt: number) {
    const { ctx, view } = this;
    const l = skyLight(sunAlt);
    const g = ctx.createLinearGradient(0, 0, 0, view.height);
    g.addColorStop(0, css(l.zenith));
    g.addColorStop(1, css(l.horizon));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, view.width, view.height);
    for (const s of STARS) {
      if (s.mag > this.limit) break;
      const p = this.at(s.v);
      if (!p) continue;
      ctx.fillStyle = css(starColor(s.bv), clamp((this.limit - s.mag) / 1.5, 0, 1));
      ctx.beginPath();
      ctx.arc(p[0], p[1], clamp(0.5 + (this.limit - s.mag) * 0.4, 0.5, 4), 0, 7);
      ctx.fill();
    }
  }

  /** Screen position of a J2000 direction, or null when out of sight. */
  private at(v: Vec, margin = 40): [number, number] | null {
    const h = apply(this.matrix, v);
    if (this.layers.ground && h[2] < -0.005) return null;
    const p = this.view.project(h);
    if (!p || p[0] < -margin || p[1] < -margin || p[0] > this.view.width + margin || p[1] > this.view.height + margin)
      return null;
    return p;
  }

  private label(
    text: string, x: number, y: number, o: {
      size: number; color: string; weight?: number; spacing?: number;
      align?: CanvasTextAlign; force?: boolean;
    },
  ): boolean {
    const { ctx } = this;
    ctx.font = `${o.weight ?? 450} ${o.size}px ${FONT}`;
    if ("letterSpacing" in ctx) ctx.letterSpacing = `${o.spacing ?? 0}px`;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    const w = ctx.measureText(text).width;
    const left = o.align === "center" ? x - w / 2 : x;
    const box: [number, number, number, number] = [left - 4, y - o.size * 0.7, left + w + 4, y + o.size * 0.7];
    if (!o.force && this.labels.some((b) => box[0] < b[2] && box[2] > b[0] && box[1] < b[3] && box[3] > b[1]))
      return false;
    this.labels.push(box);
    ctx.fillStyle = o.color;
    ctx.fillText(text, left, y);
    return true;
  }

  private segments(f: Figure, draw: (a: [number, number], b: [number, number]) => void) {
    for (const line of f.lines) {
      for (let i = 1; i < line.length; i++) {
        let a = apply(this.matrix, line[i - 1]), b = apply(this.matrix, line[i]);
        if (this.layers.ground) {
          if (a[2] < 0 && b[2] < 0) continue;
          const cut = (up: Vec, down: Vec): Vec => {
            const k = up[2] / (up[2] - down[2]);
            return norm([0, 1, 2].map((j) => up[j] + (down[j] - up[j]) * k) as Vec);
          };
          if (a[2] < 0) a = cut(b, a);
          else if (b[2] < 0) b = cut(a, b);
        }
        const p = this.view.project(a), q = this.view.project(b);
        if (!p || !q) continue;
        // Leave a gap at each star so the lines never cover them.
        const d = Math.hypot(q[0] - p[0], q[1] - p[1]);
        const gap = Math.min(6, d * 0.2);
        const ux = ((q[0] - p[0]) / d) * gap, uy = ((q[1] - p[1]) / d) * gap;
        if (d > 1) draw([p[0] + ux, p[1] + uy], [q[0] - ux, q[1] - uy]);
      }
    }
  }

  private inView(f: Figure) {
    return separation(apply(this.matrix, f.center), this.view.f) < f.radius + this.view.fov * 0.75;
  }

  private drawFigures(now: number) {
    const { ctx } = this;
    const lit = new Set(this.focus.constellations ?? []);
    if (this.selected?.kind === "constellation") lit.add(this.selected.id);
    const touring = lit.size > 0 || !!this.focus.asterism;
    // Figures come out with their stars.
    const out = clamp((this.limit - 1) / 3, 0, 1);
    if (this.layers.figures) {
      ctx.lineWidth = 1;
      ctx.strokeStyle = `rgba(150,182,232,${(touring ? 0.16 : 0.3) * out})`;
      ctx.beginPath();
      for (const f of Object.values(CONSTELLATION_FIGURES)) {
        if (lit.has(f.id) || !this.inView(f)) continue;
        this.segments(f, (a, b) => {
          ctx.moveTo(...a);
          ctx.lineTo(...b);
        });
      }
      ctx.stroke();
    }
    const strong = [...lit].map((id) => CONSTELLATION_FIGURES[id]);
    const mark = this.focus.asterism ??
      (this.selected?.kind === "asterism" ? this.selected.id : undefined);
    if (mark) strong.push(ASTERISM_FIGURES[mark]);
    for (const f of strong) {
      if (!f) continue;
      // The figure draws itself, line by line.
      const all: [[number, number], [number, number]][] = [];
      this.segments(f, (a, b) => all.push([a, b]));
      const x = this.reduced ? 1 : clamp((now - this.focusAt - 250) / 1300, 0, 1);
      const upTo = ease(x) * all.length;
      ctx.beginPath();
      all.forEach(([a, b], i) => {
        const k = clamp(upTo - i, 0, 1);
        if (!k) return;
        ctx.moveTo(...a);
        ctx.lineTo(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k);
      });
      // Constellations holding a planet are only context, so stay quieter.
      const quiet = !!this.focus.pointer;
      ctx.strokeStyle = `rgba(${PINK},${quiet ? 0.07 : 0.16})`;
      ctx.lineWidth = 7;
      ctx.stroke();
      ctx.strokeStyle = `rgba(${quiet ? "190,205,240" : "255,226,224"},${quiet ? 0.5 : 0.95})`;
      ctx.lineWidth = quiet ? 1.2 : 1.7;
      ctx.stroke();
    }
  }

  private drawFigureNames() {
    const { view } = this;
    const lit = new Set(this.focus.constellations ?? []);
    const wide = view.fov > 120;
    const out = clamp((this.limit - 1) / 3, 0, 1);
    for (const f of Object.values(CONSTELLATION_FIGURES)) {
      const on = lit.has(f.id) || this.selected?.id === f.id;
      if (!on && (wide ? f.rank > 1 : view.fov > 75 && f.rank > 2)) continue;
      const p = this.at(f.center, 0);
      if (!p) continue;
      this.label(f.name, p[0], p[1], {
        size: on ? 15 : wide ? 11.5 : 12.5, align: "center", spacing: 1.2, weight: on ? 550 : 400,
        color: on ? "rgba(255,226,224,.95)" : `rgba(168,192,232,${0.6 * out})`,
      });
    }
  }

  private drawStarNames() {
    const { view } = this;
    const faint = view.fov > 90 ? 1.05 : view.fov > 55 ? 1.9 : view.fov > 28 ? 2.9 : 5.2;
    for (const s of STARS) {
      if (s.mag > faint || s.mag > this.limit - 0.6) break;
      const text = s.name || (view.fov < 28 ? s.desig.split(" ")[0] : "");
      if (!text) continue;
      const p = this.at(s.v, 0);
      if (p) this.label(text, p[0] + 9, p[1] + 1, { size: 12, color: "rgba(224,232,250,.72)" });
    }
  }

  private drawDeepSky() {
    const { ctx, view } = this;
    for (const d of DEEP_SKY_OBJECTS) {
      const reachMag = this.limit + clamp(Math.log2(70 / view.fov) * 1.6, 0, 5);
      const want = this.selected?.id === d.id;
      if (d.mag > reachMag && !want) continue;
      const p = this.at(d.v);
      if (!p) continue;
      const r = clamp((d.size / 120) * view.perDegree, 3.5, 260);
      const a = clamp((reachMag - d.mag) / 3, 0.18, 0.5);
      // Star clusters are already there as stars; everything else is a glow.
      if (d.type !== "oc" || d.mag > 4) {
        const g = ctx.createRadialGradient(p[0], p[1], 0, p[0], p[1], r * 1.2);
        const c = d.type === "en" || d.type === "sfr" ? "240,190,205" : "205,218,250";
        g.addColorStop(0, `rgba(${c},${a})`);
        g.addColorStop(0.35, `rgba(${c},${a * 0.4})`);
        g.addColorStop(1, `rgba(${c},0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(p[0], p[1], r * 1.2, 0, 7);
        ctx.fill();
      }
      const show = d.name && (view.fov < 40 || (view.fov < 80 && d.mag < 4.6));
      if ((show || want) && this.layers.starNames)
        this.label(d.name || d.id, p[0] + Math.min(r, 40) * 0.6 + 8, p[1] + 1, { size: 11.5, color: "rgba(196,214,250,.62)" });
    }
  }

  private drawGrid() {
    const { ctx, view } = this;
    ctx.strokeStyle = "rgba(150,182,232,.16)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    const trace = (pts: AltAz[]) => {
      let last: [number, number] | null = null;
      for (const p of pts) {
        const q = view.project(fromAltAz(p));
        if (q && last && Math.hypot(q[0] - last[0], q[1] - last[1]) < view.width) {
          ctx.moveTo(...last);
          ctx.lineTo(...q);
        }
        last = q;
      }
    };
    const low = this.layers.ground ? 0 : -75;
    for (let alt = low; alt < 90; alt += 15)
      trace(Array.from({ length: 73 }, (_, i) => ({ alt, az: i * 5 })));
    for (let az = 0; az < 360; az += 30)
      trace(Array.from({ length: 19 }, (_, i) => ({ az, alt: low + ((85 - low) * i) / 18 })));
    ctx.stroke();
    for (let alt = 15; alt < 90; alt += 15) {
      const q = view.project(fromAltAz({ alt, az: view.az }));
      if (q) this.label(`${alt}°`, q[0] + 5, q[1] - 8, { size: 11, color: "rgba(150,182,232,.6)" });
    }
  }

  private drawCompass() {
    const names = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
    names.forEach((n, i) => {
      const main = n.length === 1;
      const p = this.view.project(fromAltAz({ alt: -Math.min(2.2, this.view.fov * 0.02), az: i * 45 }));
      if (p) this.label(n, p[0], p[1], {
        size: main ? 16 : 12, weight: main ? 600 : 450, align: "center", force: true,
        color: main ? "rgba(255,206,204,.95)" : "rgba(214,222,242,.6)",
      });
    });
  }

  private bodyImage(id: BodyId, size: number): HTMLCanvasElement {
    const s = Math.min(420, Math.ceil(size / 48) * 48);
    const old = this.images.get(id);
    const now = performance.now();
    if (old && old.size === s && (Math.abs(this.time - old.t) < 6 * 60_000 || now - old.at < 150))
      return old.img;
    const img = paintBody(id, this.place, this.date, s);
    this.images.set(id, { img, t: this.time, size: s, at: now });
    return img;
  }

  /** Screen angle of "up towards the zenith" at a direction. */
  private tilt(h: Vec): number {
    const a = toAltAz(h);
    const p = this.view.project(h);
    const q = this.view.project(fromAltAz({ az: a.az, alt: Math.min(89.9, a.alt + 0.5) }));
    return p && q ? Math.atan2(q[0] - p[0], p[1] - q[1]) : 0;
  }

  private drawBodies() {
    const { ctx, view } = this;
    const order = [...this.bodies].reverse();
    for (const b of order) {
      const faint = b.id === "Uranus" || b.id === "Neptune";
      const wanted = this.selected?.id === b.id || this.focus.pointer === b.id;
      if (faint && !wanted && b.mag > this.limit + (view.fov < 40 ? 3 : 0)) continue;
      if (this.layers.ground && b.h[2] < -0.012) continue;
      const p = view.project(b.h);
      if (!p || p[0] < -200 || p[1] < -200 || p[0] > view.width + 200 || p[1] > view.height + 200) continue;
      const [x, y] = p;
      const c = BODY_COLOR[b.id];
      let edge: number;
      if (b.id === "Sun" || b.id === "Moon") {
        const r = b.radius * view.perDegree + (b.id === "Moon" ? 9 : 7);
        edge = r;
        const glow = b.id === "Sun" ? 5 : 2.6;
        const g = ctx.createRadialGradient(x, y, r * 0.8, x, y, r * glow);
        const k = b.id === "Sun" ? 0.5 : 0.2 * moonLit(this.date);
        g.addColorStop(0, `rgba(${c},${k})`);
        g.addColorStop(0.4, `rgba(${c},${k * 0.25})`);
        g.addColorStop(1, `rgba(${c},0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, r * glow, 0, 7);
        ctx.fill();
        const img = this.bodyImage(b.id, r * 2.08 * this.dpr);
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(this.tilt(b.h));
        ctx.imageSmoothingQuality = "high";
        const s = r * reach(b.id);
        ctx.drawImage(img, -s, -s, s * 2, s * 2);
        ctx.restore();
      } else {
        // Brighter planets get a broader glow; close up they show a disc.
        const bright = clamp((this.limit - b.mag) / 8, 0.12, 1);
        const disc = b.radius * view.perDegree;
        const r = clamp(1.6 + bright * 3.4, 1.6, 5);
        edge = Math.max(r, disc);
        const wide = r * (3.2 + bright * 3.6);
        const g = ctx.createRadialGradient(x, y, 0, x, y, wide);
        g.addColorStop(0, `rgba(${c},${0.55 * bright + 0.2})`);
        g.addColorStop(0.3, `rgba(${c},${0.2 * bright})`);
        g.addColorStop(1, `rgba(${c},0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, wide, 0, 7);
        ctx.fill();
        ctx.fillStyle = `rgb(${c})`;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, 7);
        ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,.65)";
        ctx.beginPath();
        ctx.arc(x, y, r * 0.55, 0, 7);
        ctx.fill();
      }
      if (this.layers.starNames || wanted)
        this.label(b.id, x + edge + (this.selected?.id === b.id ? 18 : 8), y + 1, { size: 14, weight: 560, color: `rgba(${c},.96)`, force: true });
    }
  }

  private drawRing(now: number) {
    const o = this.selected!;
    if (o.kind === "constellation" || o.kind === "asterism") return;
    const p = this.at(directionOf(o, this.place, this.date));
    if (!p) return;
    const { ctx } = this;
    const b = this.bodies.find((x) => x.id === o.id);
    const r = (b && (o.id === "Moon" || o.id === "Sun") ? b.radius * this.view.perDegree + 9 : 7) + 9;
    ctx.strokeStyle = `rgba(${PINK},.95)`;
    ctx.lineWidth = 1.6;
    const turn = this.reduced ? 0 : now / 2600;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(p[0], p[1], r, turn + (i * 2 * Math.PI) / 3, turn + (i * 2 * Math.PI) / 3 + 1.5);
      ctx.stroke();
    }
  }

  /** The lecturer's arrow: a small light that shows you where to look. */
  private drawPointer(now: number) {
    const target = this.focus.pointer!;
    const v = typeof target === "string" ? this.bodies.find((b) => b.id === target)!.v : target;
    const p = this.at(v, 0);
    if (!p) return;
    const { ctx, view } = this;
    const b = typeof target === "string" ? this.bodies.find((x) => x.id === target) : undefined;
    const clear = target === "Moon" ? b!.radius * view.perDegree + 9 : 5;
    const x = clamp((now - this.focusAt - 400) / 900, 0, 1);
    if (x <= 0 && !this.reduced) return;
    const come = this.reduced ? 1 : ease(x);
    const bob = this.reduced ? 0 : Math.sin(now / 420) * 2.5;
    const gap = clear + 11 + bob + (1 - come) * 90;
    // Come from below left, clear of the label on the right.
    ctx.save();
    ctx.translate(p[0], p[1]);
    ctx.rotate((135 * Math.PI) / 180);
    ctx.translate(gap, 0);
    ctx.globalAlpha = come;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(15, -8.5);
    ctx.lineTo(12.5, -2.6);
    ctx.lineTo(36, -2.6);
    ctx.lineTo(36, 2.6);
    ctx.lineTo(12.5, 2.6);
    ctx.lineTo(15, 8.5);
    ctx.closePath();
    ctx.shadowColor = `rgba(${PINK},.9)`;
    ctx.shadowBlur = 16 * this.dpr;
    ctx.fillStyle = "rgba(255,238,236,.96)";
    ctx.fill();
    ctx.restore();
  }

  private drawMeteors(now: number) {
    if (!this.reduced && Math.random() < 0.03 && this.meteors.length < 3) {
      const rad = apply(this.matrix, this.focus.radiant!);
      const { view } = this;
      const start = view.unproject(Math.random() * view.width, Math.random() * view.height * 0.8);
      const away = separation(start, rad);
      if (start[2] > 0.15 && away > 8 && away < 120) {
        const long = (4 + Math.random() * 14) * DEG;
        const n = norm([0, 1, 2].map((i) => start[i] - rad[i] * Math.cos(away * DEG)) as Vec);
        const a = away * DEG + long;
        const to = [0, 1, 2].map((i) => rad[i] * Math.cos(a) + n[i] * Math.sin(a)) as Vec;
        this.meteors.push({ from: start, to: norm(to), start: now, life: 380 + Math.random() * 420 });
      }
    }
    const { ctx, view } = this;
    this.meteors = this.meteors.filter((m) => now - m.start < m.life);
    for (const m of this.meteors) {
      const x = (now - m.start) / m.life;
      const p = view.project(m.from), q = view.project(m.to);
      if (!p || !q) continue;
      const head = Math.min(1, x * 1.5), tail = Math.max(0, x * 1.5 - 0.5);
      const at = (k: number): [number, number] => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];
      const h = at(head), l = at(tail);
      const g = ctx.createLinearGradient(...l, ...h);
      g.addColorStop(0, "rgba(200,225,255,0)");
      g.addColorStop(1, "rgba(255,255,255,.95)");
      ctx.strokeStyle = g;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(...l);
      ctx.lineTo(...h);
      ctx.stroke();
    }
  }

  // --- Touch and mouse ------------------------------------------------------------------

  /** What is under a point on screen. */
  pick(x: number, y: number): SkyObject | null {
    let best: SkyObject | null = null, top = 26;
    const near = (p: [number, number] | null, bonus: number, make: () => SkyObject) => {
      if (!p) return;
      const d = Math.hypot(p[0] - x, p[1] - y) - bonus;
      if (d < top) (top = d), (best = make());
    };
    for (const b of this.bodies) {
      if ((b.id === "Uranus" || b.id === "Neptune") && b.mag > this.limit + (this.view.fov < 40 ? 3 : 0)) continue;
      near(this.at(b.v), 12, () => bodyObject(b.id));
    }
    if (this.layers.deepSky)
      for (const d of DEEP_SKY_OBJECTS)
        if (d.mag < this.limit + 1) near(this.at(d.v), d.name ? 5 : -4, () => deepObject(d.id));
    for (const s of STARS) {
      if (s.mag > this.limit) break;
      near(this.at(s.v), s.name ? 6 - s.mag * 1.5 : -8, () => starObject(s.i));
    }
    if (best) return best;
    const h = this.view.unproject(x, y);
    if (this.layers.ground && h[2] < 0) return null;
    return constellationObject(constellationAt(applyInverse(this.matrix, h)));
  }

  private listen() {
    const c = this.canvas;
    const touches = new Map<number, [number, number]>();
    let moved = 0, spread = 0, lastMove = 0;
    const pos = (e: PointerEvent | WheelEvent): [number, number] => {
      const r = c.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top];
    };
    c.addEventListener("pointerdown", (e) => {
      if (!this.interactive) return;
      c.setPointerCapture(e.pointerId);
      touches.set(e.pointerId, pos(e));
      if (touches.size === 1) moved = 0;
      spread = 0;
      this.spin = { x: 0, y: 0 };
    });
    c.addEventListener("pointermove", (e) => {
      const old = touches.get(e.pointerId);
      if (!old || !this.interactive) return;
      const now = pos(e);
      touches.set(e.pointerId, now);
      const dx = now[0] - old[0], dy = now[1] - old[1];
      moved += Math.hypot(dx, dy);
      if (moved < 5) return;
      this.interrupt();
      if (touches.size === 1) {
        this.release();
        this.view.pan(dx, dy);
        const dt = Math.max(8, e.timeStamp - lastMove);
        this.spin = { x: (dx / dt) * 0.6 + this.spin.x * 0.4, y: (dy / dt) * 0.6 + this.spin.y * 0.4 };
        lastMove = e.timeStamp;
      } else if (touches.size === 2) {
        const [a, b] = [...touches.values()];
        const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
        if (spread) this.view.zoom(spread / d, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
        spread = d;
        if (!this.lead) this.view.pan(dx / 2, dy / 2);
        this.spin = { x: 0, y: 0 };
      }
      this.dirty = true;
    });
    const up = (e: PointerEvent) => {
      if (!touches.delete(e.pointerId)) return;
      spread = 0;
      if (e.type === "pointercancel") return;
      if (e.timeStamp - lastMove > 60 || this.reduced) this.spin = { x: 0, y: 0 };
      if (touches.size === 0 && moved < 5) this.events.select?.(this.pick(...pos(e)));
      this.dirty = true;
    };
    c.addEventListener("pointerup", up);
    c.addEventListener("pointercancel", up);
    c.addEventListener("wheel", (e) => {
      if (!this.interactive) return;
      e.preventDefault();
      this.interrupt();
      const step = e.deltaMode === 1 ? e.deltaY * 18 : e.deltaY;
      this.view.zoom(Math.exp(clamp(step, -120, 120) * 0.0018), ...pos(e));
      this.dirty = true;
    }, { passive: false });
  }
}
