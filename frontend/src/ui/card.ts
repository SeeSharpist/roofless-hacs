// The dashboard card: tonight's sky at a glance, or a tour that plays by itself.
import { LitElement, css, html, nothing } from "lit";
import { customElement, property, query, state } from "lit/decorators.js";
import type { Place } from "../astro/sky.ts";
import { formatOf, homeOf, loadConfig } from "../ha/hass.ts";
import { azimuthOf, type Facing } from "../ha/facing.ts";
import type { Hass } from "../ha/types.ts";
import { Compass } from "../sky/compass.ts";
import { SkyEngine } from "../sky/engine.ts";
import { planTour, showiest, type Tour } from "../tour/plan.ts";
import { compass, time as clock } from "../tour/words.ts";
import { zoneAt } from "./places.ts";

export interface CardConfig {
  type: string;
  name?: string;
  height?: number;
  /** A direction by name or in degrees. Left out or "house": as set in the integration. */
  facing?: number | string;
  /** Walk through tonight's highlights without being asked. */
  tour?: boolean;
  latitude?: number;
  longitude?: number;
  time_zone?: string;
}

@customElement("roofless-card-view")
export class CardView extends LitElement {
  @property({ attribute: false, hasChanged: () => false }) hass!: Hass;
  @property({ attribute: false }) config!: CardConfig;
  @state() private tour?: Tour;
  @state() private at = -1;
  @state() private now = 0;
  @query(".sky") private skyEl!: HTMLElement;
  private engine?: SkyEngine;
  private place!: Place;
  private timer = 0;
  private hasPanel = true;
  /** Rounded to what the caption can say, so it only redraws when that changes. */
  @state() private facing = 180;
  private house: Facing = "best";
  private following = false;
  private compass = new Compass((s) => s === "on" && this.track());
  private seen = new IntersectionObserver(([e]) => (e.isIntersecting && !document.hidden ? this.wake() : this.sleep()));
  private onVisible = () => (document.hidden ? this.sleep() : this.wake());

  static styles = css`
    /* A flex box, so the picture also fills a height that is only a minimum. */
    :host { display: flex; height: 100%; }
    .frame { position: relative; flex: 1; min-width: 0; min-height: 160px; overflow: hidden; border-radius: inherit; background: #04070f; color: #f4f6fd; font: 400 15px/1.4 Geist, system-ui, sans-serif; border: 0; padding: 0; display: block; text-align: left; }
    button.frame { cursor: pointer; }
    .sky { position: absolute; inset: 0; pointer-events: none; }
    .glass {
      position: absolute; left: 12px; bottom: 12px; max-width: calc(100% - 24px); border-radius: 20px; padding: 11px 17px 12px;
      background: linear-gradient(165deg, rgba(255,255,255,.14), rgba(255,255,255,.03) 45%, rgba(255,255,255,.07)), rgba(13,20,42,.42);
      backdrop-filter: blur(20px) saturate(180%); -webkit-backdrop-filter: blur(20px) saturate(180%);
      box-shadow: inset 0 0 0 1px rgba(255,255,255,.14), inset 0 1px 0 rgba(255,255,255,.4), 0 12px 30px rgba(0,0,12,.4);
    }
    b { display: block; font-size: 18px; font-weight: 560; letter-spacing: -.015em; line-height: 1.25; }
    span { color: rgba(226,232,250,.8); font-variant-numeric: tabular-nums; }
    .frame:focus-visible { outline: 2px solid #ffc6c2; outline-offset: -3px; }
  `;

  connectedCallback() {
    super.connectedCallback();
    this.seen.observe(this);
    document.addEventListener("visibilitychange", this.onVisible);
  }
  disconnectedCallback() {
    super.disconnectedCallback();
    this.seen.disconnect();
    document.removeEventListener("visibilitychange", this.onVisible);
    this.sleep();
  }

  async firstUpdated() {
    const c = this.config, home = homeOf(this.hass);
    this.place = c.latitude != null && c.longitude != null
      ? {
          name: c.name ?? "Elsewhere", latitude: c.latitude, longitude: c.longitude, elevation: 0,
          timeZone: c.time_zone ?? (await zoneAt(c.latitude, c.longitude)),
        }
      : home;
    this.engine = new SkyEngine(this.skyEl, this.place, {
      tick: () => {
        this.now = this.engine!.time;
        if (this.following) this.facing = (Math.round(this.engine!.view.az / 45) % 8) * 45;
      },
    });
    this.engine.interactive = false;
    // Keep the horizon clear of the caption.
    this.engine.setInset({ left: 0, right: 0, top: 0, bottom: Math.min(90, this.clientHeight * 0.3) });
    this.engine.lively = !!c.tour;
    try {
      const s = await loadConfig(this.hass);
      this.engine.site = s.site;
      this.house = s.facing ?? "best";
      this.hasPanel = s.panel;
    } catch {
      // An older or missing backend: the defaults are fine.
    }
    this.wake();
  }

  private wake() {
    if (!this.engine || this.timer || !this.isConnected) return;
    this.refresh();
    this.engine.start();
    if (this.chosen === "compass" && !this.config.tour) this.compass.start(homeOf(this.hass));
    this.timer = window.setInterval(() => this.refresh(), this.config.tour ? 16_000 : 300_000);
  }
  private sleep() {
    clearInterval(this.timer);
    this.timer = 0;
    this.following = false;
    this.engine?.release();
    this.compass.stop();
    this.engine?.stop();
  }

  private get chosen() {
    const f = this.config.facing;
    return f == null || f === "" || f === "house" ? this.house : f;
  }
  private track() {
    this.following = true;
    this.engine!.interrupt();
    // The card is a window: it turns, but keeps its height above the horizon.
    this.engine!.follow(() => this.compass.at && { az: this.compass.at.az, alt: 26 });
  }

  /** Plan afresh, or step the tour on. */
  private refresh() {
    const e = this.engine!, first = this.at < 0;
    if (first || !this.config.tour || this.at + 2 >= this.tour!.stops.length) {
      this.tour = planTour({
        place: this.place, now: new Date(), gear: "eyes", site: e.site, length: "full",
        format: formatOf(this.hass, this.place.timeZone),
      });
      this.at = 0;
      const chosen = this.chosen;
      const degrees = azimuthOf(chosen as Facing) ?? (chosen === "compass" || chosen === "best" ? NaN : Number(chosen));
      const facing = Number.isFinite(degrees) ? degrees : showiest(this.place, this.tour.start);
      if (!this.following) this.facing = facing;
      const live = Date.now() > +this.tour.start - 60_000;
      if (this.tour.bright) e.layers = { ...e.layers, atmosphere: false };
      e.setFocus({});
      e.flyTo({ at: this.following ? undefined : { az: facing, alt: 26 }, fov: 105, time: this.tour.start, duration: first ? 0 : undefined })
        .then(() => live && e.setTime("live"));
      return;
    }
    const s = this.tour!.stops[++this.at];
    e.setFocus({});
    e.flyTo({ target: s.target, fov: Math.max(s.fov, 34), time: s.time }).then(() =>
      e.setFocus({
        constellations: s.constellations, asterism: s.asterism, radiant: s.radiant,
        pointer: s.point ? s.target : undefined,
      }));
  }

  private open() {
    history.pushState(null, "", "/roofless");
    window.dispatchEvent(new CustomEvent("location-changed", { detail: { replace: false } }));
  }

  render() {
    const t = this.tour;
    const f = this.place && formatOf(this.hass, this.place.timeZone);
    const s = this.at > 0 ? t?.stops[this.at] : undefined;
    const live = this.engine?.live;
    const planets = t?.summary.split(". ")[0].replace(/\.$/, "");
    const body = html`<div class="sky"></div>
      ${t && f ? html`<div class="glass">${s
        ? html`<b>${s.title}</b><span>${s.where}</span>`
        : html`<b>${this.config.name ?? (this.place.name && this.config.latitude != null ? this.place.name : live ? "The sky right now" : "Tonight’s sky")}</b>
          <span>${live ? "" : "Tonight at "}${clock(new Date(this.now || +t.start), f)}, facing ${compass(this.facing)}${planets ? html`<br>${planets}` : nothing}</span>`}</div>` : nothing}`;
    return this.hasPanel
      ? html`<button class="frame" aria-label="Open the planetarium" @click=${this.open}>${body}</button>`
      : html`<div class="frame">${body}</div>`;
  }
}
