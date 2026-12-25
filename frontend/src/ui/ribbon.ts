// The night ribbon: noon to noon in the sky's own colours, with the Moon's
// path across it. Drag the lens to move through time.
import { LitElement, css as style, html } from "lit";
import { customElement, property, query } from "lit/decorators.js";
import { HOUR, bodyAltAz, clamp, noonSpan, type Place } from "../astro/sky.ts";
import { css, skyLight } from "../sky/light.ts";
import { time as clock, type Format } from "../tour/words.ts";

@customElement("roofless-ribbon")
export class Ribbon extends LitElement {
  @property({ attribute: false }) place!: Place;
  @property({ attribute: false }) format!: Format;
  @property({ type: Number }) time = Date.now();
  @property({ attribute: false }) stops: number[] = [];
  @query("canvas") private canvas!: HTMLCanvasElement;
  @query(".lens") private lens!: HTMLElement;
  private span: [number, number] = [0, 1];
  private drawn = "";
  private resizer = new ResizeObserver(() => {
    this.drawn = "";
    this.requestUpdate();
  });

  static styles = style`
    :host { display: block; position: relative; height: 62px; touch-action: none; cursor: ew-resize; user-select: none; -webkit-user-select: none; min-width: 0; }
    canvas { position: absolute; inset: 0; width: 100%; height: 100%; }
    .lens {
      position: absolute; top: -3px; height: 48px; width: 72px; margin-left: -36px; left: 0; border-radius: 16px;
      display: grid; place-items: center; font: 600 15px/1 Geist, system-ui, sans-serif; font-variant-numeric: tabular-nums; color: #fff;
      text-shadow: 0 1px 4px rgba(0, 0, 20, 0.7); letter-spacing: -0.01em; white-space: nowrap;
      background: linear-gradient(160deg, rgba(255, 255, 255, 0.36), rgba(255, 255, 255, 0.08) 45%, rgba(255, 255, 255, 0.2));
      backdrop-filter: blur(3px) brightness(0.72);
      -webkit-backdrop-filter: blur(3px) brightness(0.72);
      box-shadow: inset 0 0 0 1.2px rgba(255, 255, 255, 0.55), inset 0 2px 5px rgba(255, 255, 255, 0.4), inset 0 -3px 8px rgba(255, 255, 255, 0.14), 0 6px 18px rgba(0, 0, 12, 0.5);
    }
    :host(:focus-visible) { outline: 2px solid #ffc6c2; outline-offset: 4px; border-radius: 14px; }
  `;

  connectedCallback() {
    super.connectedCallback();
    this.resizer.observe(this);
    this.tabIndex = 0;
    this.setAttribute("role", "slider");
    this.setAttribute("aria-label", "Time of night");
    this.addEventListener("pointerdown", this.down);
    this.addEventListener("keydown", this.key);
  }
  disconnectedCallback() {
    super.disconnectedCallback();
    this.resizer.disconnect();
    this.removeEventListener("pointerdown", this.down);
    this.removeEventListener("keydown", this.key);
  }

  private emit(t: number) {
    this.dispatchEvent(new CustomEvent("scrub", { detail: t }));
  }
  private down = (e: PointerEvent) => {
    this.setPointerCapture(e.pointerId);
    const r = this.getBoundingClientRect();
    const [a, b] = this.span;
    // Grabbing the lens keeps its offset; pressing elsewhere jumps there.
    const at = ((this.time - a) / (b - a)) * r.width;
    const off = Math.abs(e.clientX - r.left - at) < 38 ? e.clientX - r.left - at : 0;
    const move = (x: PointerEvent) =>
      this.emit(a + clamp((x.clientX - r.left - off) / r.width, 0, 0.9999) * (b - a));
    if (!off) move(e);
    const up = () => {
      this.removeEventListener("pointermove", move);
      this.removeEventListener("pointerup", up);
      this.removeEventListener("pointercancel", up);
    };
    this.addEventListener("pointermove", move);
    this.addEventListener("pointerup", up);
    this.addEventListener("pointercancel", up);
  };
  private key = (e: KeyboardEvent) => {
    const step = { ArrowLeft: -1, ArrowRight: 1, PageDown: -6, PageUp: 6 }[e.key];
    if (!step) return;
    e.preventDefault();
    e.stopPropagation();
    this.emit(this.time + (step * HOUR) / 6);
  };

  render() {
    return html`<canvas></canvas><div class="lens"></div>`;
  }

  updated() {
    if (!this.place) return;
    const [a, b] = noonSpan(new Date(this.time), this.place.timeZone);
    this.span = [+a, +b];
    const w = this.clientWidth;
    const text = clock(new Date(this.time), this.format);
    this.lens.textContent = text;
    this.setAttribute("aria-valuetext", text);
    this.setAttribute("aria-valuenow", String(Math.round((this.time - +a) / 60_000)));
    this.setAttribute("aria-valuemax", String(Math.round((+b - +a) / 60_000)));
    const x = clamp(((this.time - +a) / (+b - +a)) * w, 36, Math.max(36, w - 36));
    this.lens.style.transform = `translateX(${x.toFixed(1)}px)`;
    const p = this.place;
    const key = [+a, w, p.latitude.toFixed(2), p.longitude.toFixed(2), this.stops.join(), this.format.hour12].join();
    if (key !== this.drawn && w) {
      this.drawn = key;
      this.draw(w);
    }
  }

  private draw(w: number) {
    const dpr = Math.min(2, devicePixelRatio || 1);
    const [a, b] = this.span, h = 42;
    const c = this.canvas, g = c.getContext("2d")!;
    c.width = w * dpr;
    c.height = 62 * dpr;
    g.scale(dpr, dpr);
    g.save();
    g.beginPath();
    g.roundRect(0, 0, w, h, 14);
    g.clip();
    const n = 144;
    const sun: number[] = [], moon: number[] = [];
    for (let i = 0; i <= n; i++) {
      const t = new Date(a + ((b - a) * i) / n);
      sun.push(bodyAltAz("Sun", this.place, t).alt);
      moon.push(bodyAltAz("Moon", this.place, t).alt);
    }
    const zenith = g.createLinearGradient(0, 0, w, 0), low = g.createLinearGradient(0, 0, w, 0);
    sun.forEach((s, i) => {
      const l = skyLight(s);
      zenith.addColorStop(i / n, css(l.zenith));
      const warm = l.horizon.map((x, k) => Math.min(1, x * 0.85 + l.glow[k] * (s < 4 ? 0.55 : 0.1))) as [number, number, number];
      low.addColorStop(i / n, css(warm));
    });
    g.fillStyle = zenith;
    g.fillRect(0, 0, w, h);
    // Lay the horizon colours over the zenith ones, fading upward.
    for (let y = 0; y < h; y += 2) {
      g.globalAlpha = (y / h) ** 1.6;
      g.fillStyle = low;
      g.fillRect(0, y, w, 2);
    }
    let seed = 3;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < w / 5; i++) {
      const x = rnd() * w, y = rnd() * h * 0.8;
      const s = sun[Math.round((x / w) * n)];
      g.globalAlpha = clamp((-s - 6) / 10, 0, 1) * (0.25 + 0.6 * rnd());
      g.fillStyle = "#fff";
      g.fillRect(x, y, 1.1, 1.1);
    }
    g.globalAlpha = 1;
    g.strokeStyle = "rgba(255,255,255,.6)";
    g.lineWidth = 1.4;
    g.beginPath();
    moon.forEach((m, i) => {
      const x = (i / n) * w, y = h - 3 - (m / 90) * (h - 8);
      if (i && moon[i - 1] > 0 && m > 0) g.lineTo(x, y);
      else g.moveTo(x, y);
    });
    g.stroke();
    for (const t of this.stops) {
      const x = ((t - a) / (b - a)) * w;
      g.fillStyle = "#ffc6c2";
      g.beginPath();
      g.arc(x, h - 5, 2.6, 0, 7);
      g.fill();
    }
    g.restore();
    g.strokeStyle = "rgba(255,255,255,.2)";
    g.beginPath();
    g.roundRect(0.5, 0.5, w - 1, h - 1, 13.5);
    g.stroke();

    // Hours along the bottom, thinned to fit.
    const every = w < 420 ? 6 : w < 760 ? 3 : 2;
    g.fillStyle = "rgba(226,232,250,.62)";
    g.font = "450 12.5px Geist, system-ui, sans-serif";
    g.textAlign = "center";
    g.textBaseline = "alphabetic";
    for (let i = every; i < (b - a) / HOUR; i += every) {
      const t = new Date(a + i * HOUR);
      const text = new Intl.DateTimeFormat(this.format.locale, {
        timeZone: this.format.timeZone, hour: "numeric",
        hourCycle: this.format.hour12 ? "h12" : "h23",
        minute: this.format.hour12 ? undefined : "2-digit",
      }).format(t);
      g.fillText(text.replace(/\s/g, " "), ((+t - a) / (b - a)) * w, 58);
    }
  }
}
