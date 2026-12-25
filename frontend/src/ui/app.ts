// The planetarium: sky, glass panels, tour, and everything that ties them
// together. Used by the sidebar panel and the demo page.
import { LitElement, html, nothing, type PropertyValues, type TemplateResult } from "lit";
import { customElement, property, query, state } from "lit/decorators.js";
import {
  DAY, HOUR, altAzOf, bodyVector, noonSpan, nightOf, tonight,
  type BodyId, type Place, type SkyQuality,
} from "../astro/sky.ts";
import { announce, cloudForecast, formatOf, homeOf, loadConfig, peopleOf, zonesOf } from "../ha/hass.ts";
import { FACINGS, azimuthOf, type Facing } from "../ha/facing.ts";
import type { Hass, PlanetariumConfig } from "../ha/types.ts";
import { Voice } from "../ha/voice.ts";
import { Compass, type CompassState } from "../sky/compass.ts";
import { DEFAULT_LAYERS, SkyEngine, type Layers } from "../sky/engine.ts";
import { describe, directionOf, fovFor, search, type Info, type SkyObject } from "../sky/objects.ts";
import { planTour, showiest, type Gear, type Length, type Stop, type Tour } from "../tour/plan.ts";
import { date as day, time as clock, type Format } from "../tour/words.ts";
import { drawEyepiece } from "./eyepiece.ts";
import { icons } from "./icons.ts";
import { WONDERS, findPlaces, formatCoordinates, whereAmI, zoneAt, type Found } from "./places.ts";
import "./ribbon.ts";
import { styles } from "./styles.ts";

interface Prefs {
  layers: Layers;
  site?: SkyQuality;
  facing?: Facing;
  gear: Gear;
  length: Length;
  voice: boolean;
  glass: boolean;
  /** Set by hand, so never switched off to gain speed. */
  glassChosen?: boolean;
  recent: Found[];
}
const STORE = "roofless";
const loadPrefs = (): Prefs => {
  const base: Prefs = {
    layers: { ...DEFAULT_LAYERS }, gear: "eyes", length: "full", voice: false,
    glass: true, recent: [],
  };
  try {
    const old = JSON.parse(localStorage.getItem(STORE) ?? "{}");
    return { ...base, ...old, layers: { ...base.layers, ...old.layers } };
  } catch {
    return base;
  }
};

type Sheet = "search" | "layers" | "places" | null;

@customElement("roofless-app")
export class PlanetariumApp extends LitElement {
  static styles = styles;

  /** Home Assistant hands over a new object on every state change: not a reason to render. */
  @property({ attribute: false, hasChanged: () => false }) hass?: Hass;
  @property({ type: Boolean }) menu = false;
  /** Starting place when there is no Home Assistant around, as in the demo. */
  @property({ attribute: false }) start?: Place;

  @state() private panel: "intro" | "tour" | "info" | null = "intro";
  @state() private sheet: Sheet = null;
  @state() private place!: Place;
  @state() private tour?: Tour;
  @state() private at = 0;
  /** The stop to go back to, when the tour was left before its end. */
  @state() private paused?: number;
  @state() private info?: Info;
  @state() private red = false;
  @state() private playing = false;
  @state() private running = false;
  @state() private query = "";
  /** What came of asking the browser where we are. */
  @state() private locating = "";
  @state() private found: (SkyObject | Found)[] | null = null;
  @state() private prefs = loadPrefs();
  @state() private live = false;
  @state() private now = Date.now();
  /** Noon starting the night on show, when it is not tonight. */
  @state() private otherNight?: number;
  @state() private startAt?: number;

  @state() private compassState: CompassState = "off";
  /** The sky turns with the device just now. */
  @state() private following = false;

  @query(".sky") private skyEl!: HTMLElement;
  private engine!: SkyEngine;
  private home!: Place;
  private config?: PlanetariumConfig;
  private cloud?: (t: Date) => number | null;
  private object?: SkyObject;
  private playTimer = 0;
  private playTurn = 0;
  private voice = new Voice(() => this.hass, () => this.config?.tts_entity);
  private compass = new Compass((s) => {
    this.compassState = s;
    if (s === "on") this.track();
  });
  private onVisible = () => (document.hidden ? this.engine.stop() : this.engine.start());

  // --- Setting up -----------------------------------------------------------------------

  connectedCallback() {
    super.connectedCallback();
    if (this.engine) {
      this.engine.start();
      if (this.facing === "compass") this.compass.start(this.home);
    }
    document.addEventListener("visibilitychange", this.onVisible);
    this.addEventListener("keydown", this.keys);
    this.tabIndex = -1;
  }
  disconnectedCallback() {
    super.disconnectedCallback();
    document.removeEventListener("visibilitychange", this.onVisible);
    this.removeEventListener("keydown", this.keys);
    this.pause();
    this.engine?.release();
    this.compass.stop();
    this.engine?.stop();
    if (this.panel === "tour") announce(this.hass, "stopped");
  }

  willUpdate() {
    if (!this.home) {
      this.home = this.hass ? homeOf(this.hass) : this.start!;
      this.place = this.home;
    }
    this.toggleAttribute("plain", !this.prefs.glass);
  }

  firstUpdated() {
    this.engine = new SkyEngine(this.skyEl, this.place, {
      select: (o) => this.select(o),
      tick: () => {
        this.now = this.engine.time;
        this.live = this.engine.live;
      },
      slow: () => {
        if (this.prefs.glass && !this.prefs.glassChosen) this.save({ glass: false });
      },
      released: () => (this.following = false),
    });
    this.engine.layers = this.prefs.layers;
    this.engine.site = this.site;
    this.plan();
    // By day, open on tonight's sky rather than a blank blue one.
    const t = this.tour!;
    if (Date.now() < +t.start) this.engine.setTime(t.start);
    const first = t.stops[0];
    this.engine.flyTo({ target: first.target, fov: 118, duration: 0 });
    this.engine.view.fov = 118;
    this.sync();
    this.engine.start();
    if (this.facing === "compass") this.compass.start(this.home);
    this.connect();
    // Canvas text needs the web font to be ready.
    document.fonts?.load("500 14px Geist").then(() => this.engine.redraw(), () => undefined);
  }

  private async connect() {
    if (!this.hass) return;
    try {
      this.config = await loadConfig(this.hass);
      this.engine.site = this.site;
      if (!this.prefs.facing && this.facing !== "best" && this.panel === "intro") {
        this.plan();
        this.face(0);
      }
      if (this.config.weather_entity)
        this.cloud = await cloudForecast(this.hass, this.config.weather_entity);
    } catch (e) {
      console.warn("Roofless: some Home Assistant features are unavailable", e);
    }
    if (this.panel === "intro") this.plan();
    this.requestUpdate();
  }

  private get site(): SkyQuality {
    return this.prefs.site ?? this.config?.site ?? "suburb";
  }
  private get facing(): Facing {
    return this.prefs.facing ?? this.config?.facing ?? "best";
  }
  private get format(): Format {
    return formatOf(this.hass, this.place.timeZone);
  }
  private save(p: Partial<Prefs>) {
    this.prefs = { ...this.prefs, ...p };
    try {
      localStorage.setItem(STORE, JSON.stringify(this.prefs));
    } catch {
      // Private browsing: preferences last for this visit only.
    }
    if (this.engine) {
      this.engine.layers = this.effectiveLayers();
      this.engine.site = this.site;
      this.engine.redraw();
    }
  }
  /** The tour dims daylight by itself where it never gets dark. */
  private effectiveLayers(): Layers {
    const undim = this.tour?.bright && (this.panel === "tour" || this.panel === "intro");
    return undim ? { ...this.prefs.layers, atmosphere: false } : this.prefs.layers;
  }

  private plan() {
    this.paused = undefined;
    const now = new Date();
    this.tour = planTour({
      place: this.place, format: this.format, gear: this.prefs.gear, site: this.site,
      length: this.prefs.length, facing: azimuthOf(this.facing),
      now: this.otherNight ? new Date(this.otherNight) : now,
      night: this.otherNight ? nightOf(new Date(this.otherNight + HOUR), this.place) : undefined,
      startAt: this.startAt ? new Date(this.startAt) : undefined,
      cloud: this.cloud && this.place === this.home ? this.cloud : undefined,
    });
    this.engine.layers = this.effectiveLayers();
  }
  /** Plan again and show the sky the new tour starts with. */
  private replan(fly = true) {
    this.plan();
    if (fly) {
      const t = this.tour!;
      const live = !this.otherNight && !this.startAt && Math.abs(+t.start - Date.now()) < 60_000;
      this.engine.flyTo({ time: t.start, ...this.opening(), fov: 118 }).then(() => {
        if (live) this.engine.setTime("live");
      });
    }
  }

  // --- Which way to face ----------------------------------------------------------------------

  /** Where the tour opens, unless the device is leading the way. */
  private opening() {
    return this.following ? {} : { target: this.tour!.stops[0].target };
  }
  private chooseFacing(facing: Facing) {
    this.save({ facing });
    if (this.panel === "intro") this.plan();
    this.face(undefined, true);
  }
  /** Turn to the chosen direction. The tour keeps its own. */
  private face(duration?: number, tapped = false) {
    if (this.facing === "compass") {
      if (this.compass.state === "on") this.track();
      else this.compass.start(this.home, tapped);
      return;
    }
    this.engine.release();
    this.compass.stop();
    if (this.panel === "tour") return;
    const az = azimuthOf(this.facing) ?? showiest(this.place, this.engine.date);
    this.engine.flyTo({ at: { az, alt: 28 }, duration });
  }
  private track() {
    if (this.facing !== "compass" || this.compass.state !== "on" || this.panel === "tour") return;
    this.engine.interrupt();
    this.engine.follow(() => {
      const at = this.compass.at;
      // A phone held to be read points at the floor: show the sky ahead instead.
      return at && { az: at.az, alt: Math.max(at.alt, Math.min(18, this.engine.view.fov * 0.2)) };
    });
    this.following = true;
  }

  // --- The tour ----------------------------------------------------------------------------

  private begin(i = 0) {
    this.paused = undefined;
    this.sheet = null;
    this.running = false;
    this.panel = "tour";
    this.engine.selected = null;
    this.save({});
    announce(this.hass, "started", { stop: this.tour!.stops[i].title, total: this.tour!.stops.length });
    if (this.prefs.voice) this.playing = true;
    this.go(i);
    this.settle();
  }

  private go(i: number) {
    const { stops } = this.tour!;
    if (i < 0 || i >= stops.length) return this.finish();
    this.at = i;
    const s = stops[i];
    this.voice.stop();
    clearTimeout(this.playTimer);
    const turn = ++this.playTurn;
    this.engine.rate = 0;
    this.updateComplete.then(() => {
      this.sync();
      this.renderRoot.querySelector(".panel .scroll")?.scrollTo(0, 0);
      this.engine.setFocus({});
      this.engine
        .flyTo({ target: s.target, fov: s.fov, time: s.time })
        .then(() => {
          if (turn !== this.playTurn) return;
          this.engine.setFocus({
            constellations: s.constellations, asterism: s.asterism, radiant: s.radiant,
            pointer: s.point ? s.target : undefined,
          });
          if (this.playing) this.narrate(s, turn);
        });
    });
    if (i > 0) announce(this.hass, "stop", { stop: s.title, index: i + 1, total: stops.length });
  }

  private async narrate(s: Stop, turn: number) {
    const words = [s.title + ".", s.where, ...s.text, ...(s.coming ?? []).map((c) => c.text + ".")].join(" ");
    let spoke = false;
    const started = performance.now();
    if (this.prefs.voice) spoke = await this.voice.say(words);
    if (turn !== this.playTurn || !this.playing) return;
    // Silent, or the voice failed: leave time to read it instead.
    const read = words.split(" ").length * 290 + 3500;
    const wait = spoke ? 1600 : Math.max(1500, read - (performance.now() - started));
    this.playTimer = window.setTimeout(() => {
      if (turn !== this.playTurn) return;
      if (this.at + 1 < this.tour!.stops.length) this.go(this.at + 1);
      else this.playing = false;
    }, wait);
  }

  private togglePlay() {
    if (this.playing) return this.pause();
    this.playing = true;
    this.narrate(this.tour!.stops[this.at], ++this.playTurn);
  }
  private pause() {
    this.playing = false;
    this.playTurn++;
    clearTimeout(this.playTimer);
    this.voice.stop();
  }
  private toggleVoice() {
    const voice = !this.prefs.voice;
    this.save({ voice });
    if (this.panel !== "tour") return;
    this.pause();
    if (voice) this.togglePlay();
  }

  /** Put the tour away without losing the place in it. */
  private leaveTour() {
    if (this.at === this.tour!.stops.length - 1) return this.finish();
    this.pause();
    this.paused = this.at;
    this.panel = null;
    this.engine.setFocus({});
    this.engine.layers = this.effectiveLayers();
    this.engine.redraw();
    this.track();
    announce(this.hass, "stopped");
    this.settle();
  }
  /** After a panel came or went: recentre, and keep the keyboard working. */
  private settle() {
    this.updateComplete.then(() => {
      this.sync();
      if (!this.shadowRoot!.activeElement) this.focus({ preventScroll: true });
    });
  }
  private openIntro() {
    this.panel = "intro";
    this.plan();
    this.settle();
  }

  private finish() {
    const done = this.at === this.tour!.stops.length - 1;
    this.pause();
    this.panel = "intro";
    this.engine.setFocus({});
    this.plan();
    this.track();
    announce(this.hass, done ? "finished" : "stopped");
    this.updateComplete.then(() => this.sync());
  }

  // --- Looking around -------------------------------------------------------------------------

  private select(o: SkyObject | null, fly = false) {
    if (this.sheet) this.sheet = null;
    if (!o) return;
    if (this.panel === "tour") {
      this.pause();
      this.paused = this.at;
      announce(this.hass, "stopped");
    }
    this.object = o;
    this.engine.selected = o;
    this.engine.setFocus({});
    this.panel = "info";
    this.describe();
    this.updateComplete.then(() => {
      this.sync();
      if (fly && this.info!.up)
        this.engine.flyTo({ target: this.targetOf(o), fov: fovFor(o) });
      this.engine.redraw();
    });
  }
  private targetOf = (o: SkyObject) => o.v ?? (o.id as BodyId);
  private describe() {
    const t = this.engine.date;
    this.info = describe(this.object!, this.place, t, this.format, tonight(t, this.place), this.site);
  }
  private async showAt(t: Date) {
    await this.engine.flyTo({ time: t, target: this.targetOf(this.object!), fov: fovFor(this.object!) });
    this.describe();
  }
  private closePanel() {
    if (this.panel === "tour") return this.leaveTour();
    this.panel = null;
    this.object = undefined;
    this.engine.selected = null;
    this.engine.layers = this.effectiveLayers();
    this.engine.redraw();
    this.settle();
  }

  /** Keep the camera centred on the part of the sky no panel covers. */
  private sync() {
    const box = this.getBoundingClientRect();
    const panel = this.renderRoot.querySelector<HTMLElement>(".panel");
    const inset = { left: 0, right: 0, top: 0, bottom: 0 };
    if (panel) {
      const p = panel.getBoundingClientRect();
      if (box.width > 760) inset.left = p.right - box.left;
      else {
        inset.bottom = box.bottom - box.top - (p.top - box.top) ;
        inset.top = 60;
      }
    }
    if (box.width > 760) {
      inset.bottom = 112;
      inset.top = 40;
    }
    this.engine?.setInset(inset);
  }

  private keys = (e: KeyboardEvent) => {
    if ((e.composedPath()[0] as HTMLElement).tagName === "INPUT") {
      if (e.key === "Escape") this.sheet = null;
      e.stopPropagation();
      return;
    }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const v = this.engine.view, step = v.fov / 12;
    const touring = this.panel === "tour";
    if (e.key.startsWith("Arrow") && !touring) this.engine.release();
    if (e.key === "ArrowRight" && touring) this.go(Math.min(this.at + 1, this.tour!.stops.length - 1));
    else if (e.key === "ArrowLeft" && touring) this.go(Math.max(0, this.at - 1));
    else if (e.key === "ArrowRight") v.az += step;
    else if (e.key === "ArrowLeft") v.az -= step;
    else if (e.key === "ArrowUp") v.alt += step;
    else if (e.key === "ArrowDown") v.alt -= step;
    else if (e.key === "+" || e.key === "=") v.zoom(0.8);
    else if (e.key === "-") v.zoom(1.25);
    else if (e.key === "/") this.open("search");
    else if (e.key === "Escape" && this.sheet) this.sheet = null;
    else if (e.key === "Escape" && this.panel) this.closePanel();
    else return;
    v.update();
    this.engine.redraw();
    e.preventDefault();
    e.stopPropagation();
  };

  private open(s: Sheet) {
    this.sheet = this.sheet === s ? null : s;
    this.locating = "";
    this.query = "";
    this.found = null;
    if (this.sheet === "search" || this.sheet === "places")
      this.updateComplete.then(() => this.renderRoot.querySelector<HTMLInputElement>(".sheet input")?.focus());
  }

  // --- Time ----------------------------------------------------------------------------------

  private scrub(t: number) {
    this.engine.interrupt();
    this.running = false;
    this.engine.setTime(new Date(t));
    this.now = t;
    if (this.panel === "tour") this.pause();
    if (this.panel === "info") this.describe();
  }
  private goLive() {
    this.running = false;
    this.otherNight = undefined;
    if (this.panel === "tour") this.finish();
    this.engine.flyTo({ time: new Date() }).then(() => {
      this.engine.setTime("live");
      if (this.panel === "info") this.describe();
    });
    if (this.panel === "intro") this.plan();
  }
  private toggleRun() {
    this.running = !this.running;
    this.engine.live = false;
    this.engine.rate = this.running ? 900 : 0;
    if (this.panel === "tour") this.pause();
  }
  private shiftDay(n: number) {
    this.running = false;
    this.startAt = undefined;
    const [noon] = noonSpan(new Date(+this.tour!.night.start + HOUR), this.place.timeZone);
    const next = +noon + n * DAY;
    const [today] = noonSpan(tonight(new Date(), this.place).darkest, this.place.timeZone);
    const target = noonSpan(new Date(next + HOUR), this.place.timeZone)[0];
    this.otherNight = +target === +today ? undefined : +target;
    if (this.panel !== "intro") {
      this.pause();
      this.engine.setFocus({});
      this.panel = "intro";
      this.engine.selected = null;
      this.updateComplete.then(() => this.sync());
    }
    this.replan();
  }
  private shiftStart(n: number) {
    const [first, last] = this.tour!.window;
    const half = HOUR / 2;
    const t = +this.tour!.start;
    const next = n > 0 ? (Math.floor(t / half) + 1) * half : (Math.ceil(t / half) - 1) * half;
    if (next >= +last) return;
    this.startAt = next <= +first ? undefined : next;
    this.replan();
  }

  // --- Places ----------------------------------------------------------------------------------

  private async travel(p: Place, remember = true) {
    this.sheet = null;
    this.running = false;
    this.pause();
    this.engine.setFocus({});
    this.engine.selected = null;
    if (remember && p !== this.home) {
      const recent = [p as Found, ...this.prefs.recent.filter((r) => r.name !== p.name || r.note !== (p as Found).note)].slice(0, 4);
      this.save({ recent });
    }
    this.place = p;
    this.startAt = undefined;
    this.otherNight = undefined;
    this.panel = "intro";
    this.plan();
    await this.updateComplete;
    this.sync();
    const t = this.tour!;
    await this.engine.flyTo({ place: p, time: t.start, ...this.opening(), fov: 118 });
    if (Math.abs(+t.start - Date.now()) < 60_000) this.engine.setTime("live");
  }
  private async travelZone(z: { name: string; latitude: number; longitude: number }) {
    this.travel({ ...z, elevation: 0, timeZone: await zoneAt(z.latitude, z.longitude) }, false);
  }

  private async type(e: InputEvent) {
    const q = (this.query = (e.target as HTMLInputElement).value);
    if (this.sheet === "search") {
      this.found = q.trim() ? search(q) : null;
      return;
    }
    this.locating = "";
    const found = q.trim().length > 1 ? await findPlaces(q, this.home).catch(() => []) : null;
    if (q === this.query && this.sheet === "places") this.found = found;
  }
  private async locate() {
    this.locating = "Finding you\u2026";
    try {
      const place = await whereAmI();
      this.locating = "";
      if (this.sheet === "places") this.travel(place);
    } catch (e) {
      this.locating = (e as Error).message;
    }
  }

  // --- Rendering ---------------------------------------------------------------------------------

  protected updated(c: PropertyValues) {
    if (c.has("at") || c.has("panel") || c.has("info") || c.has("tour")) {
      const canvas = this.renderRoot.querySelector<HTMLCanvasElement>(".scope canvas");
      const s = this.tour?.stops[this.at];
      if (canvas && this.panel === "tour" && s?.eyepiece) drawEyepiece(canvas, s.eyepiece, this.place, s.time);
      if (canvas && this.panel === "info" && this.info?.body) drawEyepiece(canvas, this.info.body, this.place, this.engine.date);
    }
  }

  render() {
    const f = this.format;
    const t = new Date(this.now);
    return html`
      <div class="sky"></div>
      <div class="${this.panel === "tour" ? "touring" : ""} ${this.sheet === "places" ? "placing" : ""}">
        <div class="glass where-am-i">
          ${this.menu ? html`<button class="icon" aria-label="Open the sidebar" @click=${this.sidebar}>${icons.menu}</button>` : nothing}
          <button class="place" aria-label="Change place" aria-expanded=${this.sheet === "places"} @click=${() => this.open("places")}>
            ${icons.pin}<span><b>${this.place.name}</b><small>${clock(t, f)}, ${day(t, f)}</small></span>
          </button>
        </div>
        <div class="glass tools">
          ${this.tool("search", "Search the sky", icons.search, this.sheet === "search", () => this.open("search"))}
          ${this.tool("layers", "What to show", icons.layers, this.sheet === "layers", () => this.open("layers"))}
          ${this.tool("red", "Red light, to keep your night vision", icons.eye, this.red, () => (this.red = !this.red), true)}
          ${document.fullscreenEnabled ? html`<button class="icon wide" aria-label="Full screen" title="Full screen" @click=${this.fullscreen}>${icons.full}</button>` : nothing}
        </div>
        ${this.panel === "intro" ? this.renderIntro() : this.panel === "tour" ? this.renderStop() : this.panel === "info" ? this.renderInfo() : this.renderReopen()}
        ${this.renderRibbon()}
        ${this.renderFollow()}
        ${this.sheet === "search" ? this.renderSearch() : this.sheet === "places" ? this.renderPlaces() : this.sheet === "layers" ? this.renderLayers() : nothing}
      </div>
      ${this.red ? html`<div class="red"></div>` : nothing}
    `;
  }

  private tool(_id: string, label: string, icon: unknown, on: boolean, click: () => void, toggle = false) {
    return toggle
      ? html`<button class="icon" aria-label=${label} title=${label} aria-pressed=${on} @click=${click}>${icon}</button>`
      : html`<button class="icon" aria-label=${label} title=${label} aria-expanded=${on} @click=${click}>${icon}</button>`;
  }
  private closeButton(label: string, click: () => void) {
    return html`<button class="icon corner" aria-label=${label} @click=${click}>${icons.close}</button>`;
  }
  private facts(list: [string, string][]) {
    return list.length
      ? html`<dl class="facts">${list.map(([k, v]) => html`<div><dt>${k}</dt><dd>${v}</dd></div>`)}</dl>`
      : nothing;
  }
  private dial(az: number) {
    return html`<span class="dial"><svg viewBox="0 0 24 24" width="24" height="24" style="transform:rotate(${az.toFixed(0)}deg)" aria-hidden="true"><path d="M12 2.5 16.5 13H7.5z" fill="#ffc6c2"></path><path d="M12 21.5 7.5 13h9z" fill="rgba(255,255,255,.35)"></path></svg></span>`;
  }
  private segments<T extends string>(label: string, value: T, options: [T, string][], set: (v: T) => void) {
    return html`<div class="choice"><span>${label}</span><div class="segments" role="group" aria-label=${label}>
      ${options.map(([v, text]) => html`<button aria-pressed=${v === value} @click=${() => set(v)}>${text}</button>`)}
    </div></div>`;
  }

  private renderIntro(): TemplateResult {
    const t = this.tour, f = this.format;
    if (!t) return html``;
    const middle = t.stops.slice(1, -1);
    const [, , ...rest] = t.stops[0].text;
    const weather = rest.find((x) => x.startsWith("The forecast"));
    const live = t.stops[0].title.endsWith("now");
    return html`<section class="glass panel" aria-label="Tonight">
      ${this.closeButton("Hide this panel", () => this.closePanel())}
      <div class="scroll">
        <div class="kind">${day(t.start, f, "long")}</div>
        <h2>${this.otherNight ? "The sky that night" : live ? "The sky right now" : "Tonight’s sky"}</h2>
        <p>${t.bright ? t.stops[0].text[0] : t.summary}</p>
        ${weather ? html`<p>${weather}</p>` : nothing}
        <div class="program" aria-label="On the tour">
          ${middle.map((s, i) => html`<button @click=${() => this.begin(i + 1)}>${s.title.replace(/^The /, "")}</button>`)}
        </div>
        <div style="height:10px"></div>
        ${this.segments<Length>("Length", this.prefs.length, [["short", "Short"], ["full", "Full"]], (length) => (this.save({ length }), this.plan()))}
        ${this.segments<Gear>("Looking with", this.prefs.gear, [["eyes", "Eyes"], ["binoculars", "Binoculars"], ["telescope", "Telescope"]], (gear) => (this.save({ gear }), this.plan()))}
        ${t.bright ? nothing : html`<div class="choice"><span>Starts at</span><div class="stepper">
          <button class="icon" aria-label="Start earlier" ?disabled=${!this.startAt} @click=${() => this.shiftStart(-1)}>${icons.minus}</button>
          <span>${clock(t.start, f)}</span>
          <button class="icon" aria-label="Start later" @click=${() => this.shiftStart(1)}>${icons.plus}</button>
        </div></div>`}
      </div>
      <div class="foot"><button class="primary" @click=${() => this.begin()}>Start the tour</button></div>
    </section>`;
  }

  /** What a closed panel shrinks to, so there is always a way back. */
  private renderReopen(): TemplateResult {
    const i = this.paused;
    if (i === undefined)
      return html`<div class="glass reopen"><button class="back" @click=${this.openIntro}>${icons.star}<span><b>${this.otherNight ? "Tour of that night" : "Tonight’s tour"}</b></span></button></div>`;
    const { stops } = this.tour!;
    return html`<div class="glass reopen">
      <button class="back" @click=${() => this.begin(i)}>${icons.play}<span><b>Continue the tour</b><small>${stops[i].title}, ${i + 1} of ${stops.length}</small></span></button>
      <button class="icon" aria-label="End the tour" title="End the tour" @click=${this.openIntro}>${icons.close}</button>
    </div>`;
  }

  private renderStop(): TemplateResult {
    const { stops } = this.tour!;
    const s = stops[this.at];
    const v = typeof s.target === "string" ? bodyVector(s.target, this.place, s.time).dir : s.target;
    const { az } = altAzOf(v, this.place, s.time);
    const last = this.at === stops.length - 1;
    return html`<section class="glass panel tour" aria-label="Guided tour">
      ${this.closeButton("Hide the tour", () => this.closePanel())}
      <div class="scroll" aria-live="polite">
        <div class="kind">${s.kind}</div>
        <h2 style="padding-right:36px">${s.title}</h2>
        <div class="look">${this.dial(az)}<span>${s.where}</span></div>
        ${s.eyepiece ? html`<div class="scope" style="margin-top:14px"><canvas role="img" aria-label="${s.title} in a telescope"></canvas></div>` : nothing}
        ${s.text.map((x) => html`<p>${x}</p>`)}
        ${s.coming?.length ? html`<ul class="coming">${s.coming.map((c) => {
          const [when, ...what] = c.text.split(": ");
          return html`<li><b>${when}</b>${what.join(": ")}</li>`;
        })}</ul>` : nothing}
        ${this.facts(s.facts)}
      </div>
      <div class="steps">${stops.map((x, i) => html`<button class=${i < this.at ? "done" : ""} aria-label="Stop ${i + 1}, ${x.title}" title=${x.title} aria-current=${i === this.at ? "step" : nothing} @click=${() => this.go(i)}></button>`)}</div>
      <div class="deck">
        <span class="count">${this.at + 1} of ${stops.length}</span>
        ${this.voice.available ? html`<button class="icon" aria-label=${this.prefs.voice ? "Stop reading aloud" : "Read the tour aloud"} title=${this.prefs.voice ? "Stop reading aloud" : "Read the tour aloud"} aria-pressed=${this.prefs.voice} @click=${this.toggleVoice}>${this.prefs.voice ? icons.voice : icons.mute}</button>` : nothing}
        <button class="icon" aria-label=${this.playing ? "Pause" : "Play the tour by itself"} title=${this.playing ? "Pause" : "Play the tour by itself"} @click=${this.togglePlay}>${this.playing ? icons.pause : icons.play}</button>
        <button class="icon" aria-label="Previous stop" ?disabled=${this.at === 0} @click=${() => this.go(this.at - 1)}>${icons.back}</button>
        <button class="icon go" aria-label=${last ? "Finish" : "Next stop"} @click=${() => (last ? this.finish() : this.go(this.at + 1))}>${last ? icons.close : icons.next}</button>
      </div>
    </section>`;
  }

  private renderInfo(): TemplateResult {
    const i = this.info!;
    const { az } = altAzOf(directionOf(this.object!, this.place, this.engine.date), this.place, this.engine.date);
    return html`<section class="glass panel" aria-label=${i.title}>
      ${this.closeButton("Close", () => this.closePanel())}
      <div class="scroll" aria-live="polite">
        <div class="kind">${i.kind}</div>
        <h2 style="padding-right:36px">${i.title}</h2>
        <div class="look">${this.dial(az)}<span>${i.where}</span></div>
        ${i.body ? html`<div class="scope" style="margin-top:14px"><canvas role="img" aria-label="${i.title} in a telescope"></canvas></div>` : nothing}
        ${i.text ? html`<p>${i.text}</p>` : nothing}
        ${this.facts(i.facts)}
        ${i.best ? html`<div style="margin-top:20px"><button class="quiet" @click=${() => this.showAt(i.best!)}>See it at ${clock(i.best, this.format)}</button></div>` : nothing}
      </div>
    </section>`;
  }

  private renderRibbon(): TemplateResult {
    const f = this.format;
    const start = noonSpan(new Date(this.now), this.place.timeZone)[0];
    const stops = this.tour ? [...new Set(this.tour.stops.slice(1, -1).map((s) => +s.time))] : [];
    return html`<div class="glass ribbon">
      <div class="side controls">
        <button class="icon" aria-label=${this.running ? "Stop time" : "Run time forward"} title=${this.running ? "Stop time" : "Run time forward"} aria-pressed=${this.running} @click=${this.toggleRun}>${this.running ? icons.pause : icons.play}</button>
        <button class="pill" aria-pressed=${this.live} @click=${this.goLive}>Now</button>
      </div>
      <roofless-ribbon .place=${this.place} .format=${f} .time=${this.now} .stops=${stops} @scrub=${(e: CustomEvent<number>) => this.scrub(e.detail)}></roofless-ribbon>
      <div class="side">
        <button class="icon" aria-label="Previous night" @click=${() => this.shiftDay(-1)}>${icons.back}</button>
        <span class="day">${day(new Date(+start + HOUR), f)}</span>
        <button class="icon" aria-label="Next night" @click=${() => this.shiftDay(1)}>${icons.next}</button>
      </div>
    </div>`;
  }

  /** After a drag, or where the device wants to be asked first. */
  private renderFollow() {
    const ask = this.compassState === "ask";
    if (this.facing !== "compass" || this.following || this.panel === "tour" || !(ask || this.compassState === "on")) return nothing;
    return html`<button class="glass follow" @click=${() => (ask ? this.compass.start(this.home, true) : this.track())}>${icons.compass}${ask ? "Turn on the compass" : "Follow the compass"}</button>`;
  }

  private renderFacing(): TemplateResult {
    const compass = !window.isSecureContext ? "Needs Home Assistant to be opened over https" : ({
      none: "This device has no compass", denied: "This device did not allow it",
    } as Partial<Record<CompassState, string>>)[this.compassState] ?? "The sky turns as you move this device";
    return html`<fieldset class="facing">
      <legend>Which way to face first</legend>
      ${FACINGS.map(([v, text]) => html`<label class="row ${azimuthOf(v) === undefined ? "" : "half"}">
        <input type="radio" name="facing" .checked=${v === this.facing} @change=${() => this.chooseFacing(v)}>
        <span>${text}${v === "compass" ? html`<small role="status">${compass}</small>` : nothing}</span>
      </label>`)}
    </fieldset>`;
  }

  private renderSearch(): TemplateResult {
    const found = this.found as SkyObject[] | null;
    const now = this.engine.date;
    const row = (o: SkyObject) => {
      const up = altAzOf(directionOf(o, this.place, now), this.place, now).alt > 0;
      return html`<button class="row" @click=${() => this.select(o, true)}>${icons.star}<span>${o.name}<small>${o.note}</small></span><em>${up ? "Up now" : ""}</em></button>`;
    };
    return html`<section class="glass sheet" aria-label="Search the sky">
      <div class="scroll">
        <label class="field">${icons.search}<input id="find" type="text" placeholder="Planet, star, constellation" autocomplete="off" .value=${this.query} @input=${this.type}
          @keydown=${(e: KeyboardEvent) => e.key === "Enter" && found?.[0] && this.select(found[0], true)}></label>
        ${found
          ? found.length ? html`<div style="margin-top:10px">${found.map(row)}</div>` : html`<div class="none">Nothing by that name. Try a planet, a constellation or a number such as M31.</div>`
          : html`<h4>Try</h4>${["The Moon", "Jupiter", "Orion", "Pleiades", "Polaris"].map((n) => search(n, 1)[0]).map(row)}`}
      </div>
    </section>`;
  }

  private renderPlaces(): TemplateResult {
    const found = this.found as Found[] | null;
    const row = (p: Found, icon = icons.pin) => html`<button class="row" @click=${() => this.travel(p)}>${icon}<span>${p.name}<small>${p.note}</small></span></button>`;
    const zones = this.hass ? zonesOf(this.hass) : [];
    const people = this.hass ? peopleOf(this.hass) : [];
    return html`<section class="glass sheet left" aria-label="Change place">
      <div class="scroll">
        <label class="field">${icons.search}<input id="place" type="text" placeholder="City, postcode or coordinates" autocomplete="off" .value=${this.query} @input=${this.type}
          @keydown=${(e: KeyboardEvent) => e.key === "Enter" && found?.[0] && this.travel(found[0])}></label>
        ${found
          ? found.length ? html`<div style="margin-top:10px">${found.map((p) => row(p))}</div>` : html`<div class="none">Nothing found. Try a nearby town, a postal code, or coordinates such as 48.9, 2.4.</div>`
          : html`
            <div style="margin-top:10px">
              <button class="row" @click=${() => this.travel(this.home)}>${icons.home}<span>${this.home.name}<small>${this.hass ? "Your home" : formatCoordinates(this.home.latitude, this.home.longitude)}</small></span></button>
              <button class="row" @click=${this.locate}>${icons.locate}<span>Use my location<small role="status">${this.locating || "Where this device is now"}</small></span></button>
              ${zones.slice(0, 6).map((z) => html`<button class="row" @click=${() => this.travelZone(z)}>${icons.pin}<span>${z.name}<small>Your zone</small></span></button>`)}
              ${people.slice(0, 4).map((z) => html`<button class="row" @click=${() => this.travelZone(z)}>${icons.pin}<span>${z.name}<small>Where their phone is now</small></span></button>`)}
            </div>
            ${this.prefs.recent.length ? html`<h4>Recent</h4>${this.prefs.recent.map((p) => row(p))}` : nothing}
            <h4>Worth the trip</h4>${WONDERS.map((p) => row(p, icons.star))}`}
      </div>
    </section>`;
  }

  private renderLayers(): TemplateResult {
    const names: [keyof Layers, string, string][] = [
      ["figures", "Constellation lines", ""],
      ["names", "Constellation names", ""],
      ["starNames", "Star and planet names", ""],
      ["deepSky", "Clusters, nebulae and galaxies", ""],
      ["milkyWay", "Milky Way", ""],
      ["ground", "Horizon", "Turn off to see below it"],
      ["atmosphere", "Daylight and glow", "Turn off for stars at noon"],
      ["grid", "Height and direction grid", ""],
    ];
    const toggle = (label: string, note: string, on: boolean, set: () => void) =>
      html`<button class="row" role="switch" aria-checked=${on} @click=${set}><span>${label}${note ? html`<small>${note}</small>` : nothing}</span><i class="switch"></i></button>`;
    return html`<section class="glass sheet" aria-label="What to show">
      <div class="scroll">
        <h3>Your sky</h3>
        <div class="segments" role="group" aria-label="How dark your sky is">
          ${([["city", "City"], ["suburb", "Suburb"], ["rural", "Dark"]] as [SkyQuality, string][]).map(([v, text]) =>
            html`<button aria-pressed=${v === this.site} @click=${() => { this.save({ site: v }); if (this.panel === "intro") this.plan(); }}>${text}</button>`)}
        </div>
        ${this.renderFacing()}
        ${names.map(([k, label, note]) => toggle(label, note, this.prefs.layers[k], () => this.save({ layers: { ...this.prefs.layers, [k]: !this.prefs.layers[k] } })))}
        ${toggle("Glass blur", "Turn off on slower tablets", this.prefs.glass, () => this.save({ glass: !this.prefs.glass, glassChosen: true }))}
      </div>
    </section>`;
  }

  private sidebar() {
    this.dispatchEvent(new CustomEvent("hass-toggle-menu", { bubbles: true, composed: true }));
  }
  private fullscreen() {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen().catch(() => undefined);
  }
}
