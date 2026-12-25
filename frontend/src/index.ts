// Loaded on every Home Assistant page, so it stays tiny: it only registers the
// card and the panel, and fetches the rest when one of them is shown.
import type { CardConfig } from "./ui/card.ts";
import { FACINGS } from "./ha/facing.ts";
import { loadFonts } from "./ui/fonts.ts";
import type { Hass } from "./ha/types.ts";

const app = () => (loadFonts(import.meta.url), import("./ui/app.ts"));
const cardView = () => (loadFonts(import.meta.url), import("./ui/card.ts"));

class PlanetariumPanel extends HTMLElement {
  private view?: HTMLElement & { hass?: Hass; menu?: boolean };
  private _hass?: Hass;
  private _narrow = false;

  set hass(h: Hass) {
    this._hass = h;
    this.pass();
  }
  set narrow(n: boolean) {
    this._narrow = n;
    this.pass();
  }
  connectedCallback() {
    this.style.cssText = "display:block;height:100vh;height:100dvh;background:#04070f";
    this.pass();
  }
  private async pass() {
    if (!this._hass || !this.isConnected) return;
    if (!this.view) {
      this.view = document.createElement("roofless-app");
      this.view.hass = this._hass;
      await app();
      this.append(this.view);
    }
    this.view.hass = this._hass;
    this.view.menu = this._narrow || this._hass.dockedSidebar === "always_hidden";
  }
}

type CardElement = HTMLElement & { hass?: Hass; config?: CardConfig };

class PlanetariumCard extends HTMLElement {
  private config?: CardConfig;
  private view?: CardElement;
  private card?: HTMLElement;
  private _hass?: Hass;

  static getStubConfig = () => ({});
  static getConfigForm = () => ({
    schema: [
      { name: "name", selector: { text: {} } },
      { name: "tour", selector: { boolean: {} } },
      {
        name: "facing",
        selector: {
          select: {
            mode: "list",
            options: [["house", "As set in the integration"], ...FACINGS].map(([value, label]) => ({ value, label })),
          },
        },
      },
      { name: "height", selector: { number: { min: 160, max: 1200, unit_of_measurement: "px", mode: "box" } } },
      {
        name: "", type: "expandable", title: "Another place", flatten: true,
        schema: [
          { name: "latitude", selector: { number: { min: -90, max: 90, step: "any", mode: "box" } } },
          { name: "longitude", selector: { number: { min: -180, max: 180, step: "any", mode: "box" } } },
          { name: "time_zone", selector: { text: {} } },
        ],
      },
    ],
    computeLabel: (s: { name: string }) =>
      ({
        name: "Name", tour: "Play tonight's tour", facing: "Which way to face",
        height: "Height", latitude: "Latitude", longitude: "Longitude",
        time_zone: "Time zone (worked out from the place if empty)",
      })[s.name],
  });

  setConfig(config: CardConfig) {
    if ((config.latitude == null) !== (config.longitude == null))
      throw new Error("Set both latitude and longitude, or neither");
    this.config = config;
    this.view?.remove();
    this.view = undefined;
    this.build();
  }
  set hass(h: Hass) {
    this._hass = h;
    if (this.view) this.view.hass = h;
    else this.build();
  }
  getCardSize() {
    return Math.ceil((this.config?.height ?? 320) / 50);
  }
  getGridOptions() {
    return { columns: 12, rows: 6, min_columns: 6, min_rows: 3 };
  }
  private async build() {
    if (!this.config || !this._hass || this.view) return;
    if (!this.card) {
      this.card = document.createElement("ha-card");
      this.append(this.card);
    }
    // In a sections grid the card fills its cell; elsewhere it needs a height.
    this.card.style.cssText = `display:block;overflow:hidden;height:100%;min-height:${this.config.height ?? 160}px`;
    const view = (this.view = document.createElement("roofless-card-view") as CardElement);
    view.config = this.config;
    view.hass = this._hass;
    view.style.height = this.config.height ? `${this.config.height}px` : "100%";
    if (!this.config.height) view.style.minHeight = "320px";
    await cardView();
    if (this.view === view) this.card.append(view);
  }
}

// Home Assistant replaces the registry of elements while it starts. This file is
// small enough to run before that, and then dashboards say the card does not
// exist. So look again once Home Assistant itself is there.
const register = () => {
  if (!customElements.get("roofless-panel")) customElements.define("roofless-panel", PlanetariumPanel);
  if (!customElements.get("roofless-card")) customElements.define("roofless-card", PlanetariumCard);
};
register();
customElements.whenDefined("home-assistant").then(register);

const w = window as unknown as { customCards?: { type?: string }[] };
w.customCards ??= [];
if (!w.customCards.some((c) => c.type === "roofless-card"))
  w.customCards.push({
    type: "roofless-card", name: "Roofless",
    description: "Tonight's sky from your home, with an optional guided tour.",
    preview: true,
  } as { type: string });
console.info(`%c Roofless ${__VERSION__} `, "background:#131a33;color:#ffc6c2;border-radius:4px");
