import { type Place } from "../astro/sky.ts";
import type { Format } from "../tour/words.ts";
import type { Hass, PlanetariumConfig } from "./types.ts";

export const homeOf = (h: Hass): Place => ({
  name: h.config.location_name || "Home",
  latitude: h.config.latitude,
  longitude: h.config.longitude,
  elevation: h.config.elevation,
  timeZone: h.config.time_zone,
});

/** Zones from the map, for "the sky over grandma's house". */
export const zonesOf = (h: Hass): Pick<Place, "name" | "latitude" | "longitude">[] =>
  Object.values(h.states)
    .filter((s) => s.entity_id.startsWith("zone.") && s.entity_id !== "zone.home")
    .map((s) => ({
      name: s.attributes.friendly_name ?? s.entity_id.slice(5),
      latitude: s.attributes.latitude, longitude: s.attributes.longitude,
    }))
    .filter((z) => Number.isFinite(z.latitude) && Number.isFinite(z.longitude));

/** People who are out, as far as their phones say: "the sky over Sam". */
export const peopleOf = (h: Hass): Pick<Place, "name" | "latitude" | "longitude">[] =>
  Object.values(h.states)
    .filter((s) => s.entity_id.startsWith("person.") && s.state !== "home")
    .map((s) => ({
      name: s.attributes.friendly_name ?? s.entity_id.slice(7),
      latitude: s.attributes.latitude, longitude: s.attributes.longitude,
    }))
    .filter((z) => Number.isFinite(z.latitude) && Number.isFinite(z.longitude));

export function formatOf(h: Hass | undefined, timeZone: string): Format {
  const tf = h?.locale?.time_format;
  const language = h?.locale?.language ?? h?.language ?? navigator.language ?? "en";
  // The tour speaks English, so dates do too, in the reader's regional order.
  const locale = language.startsWith("en") ? language : "en-GB";
  const by = tf === "system" ? undefined : locale;
  return {
    timeZone, locale,
    hour12: tf === "12" ? true : tf === "24" ? false
      : !!new Intl.DateTimeFormat(by, { hour: "numeric" }).resolvedOptions().hour12,
    miles: h ? h.config.unit_system?.length === "mi" : locale === "en-US",
  };
}

const CLOUD: Record<string, number> = {
  "clear-night": 5, sunny: 5, windy: 15, partlycloudy: 45, "windy-variant": 60,
  cloudy: 90, fog: 95, hail: 95, lightning: 95, "lightning-rainy": 95,
  pouring: 100, rainy: 95, snowy: 95, "snowy-rainy": 95, exceptional: 90,
};
interface Forecast {
  datetime: string;
  condition?: string;
  cloud_coverage?: number;
}
/** Hourly cloud cover, as a lookup by time. */
export async function cloudForecast(h: Hass, entity: string): Promise<((t: Date) => number | null) | undefined> {
  const forecast = await new Promise<Forecast[] | null>((resolve, reject) => {
    let stop: (() => void) | undefined, over = false;
    const finish = (f: Forecast[] | null) => {
      if (over) return;
      over = true;
      clearTimeout(timer);
      resolve(f);
      stop?.();
    };
    const timer = setTimeout(() => finish(null), 8000);
    h.connection
      .subscribeMessage<{ forecast: Forecast[] | null }>(
        (m) => finish(m.forecast),
        { type: "weather/subscribe_forecast", forecast_type: "hourly", entity_id: entity },
      )
      .then((s) => {
        stop = s;
        if (over) s();
      }, reject);
  });
  if (!forecast?.length) return undefined;
  const hours = forecast.map((f) => ({
    t: +new Date(f.datetime),
    c: f.cloud_coverage ?? CLOUD[f.condition ?? ""] ?? null,
  }));
  return (t) => {
    const near = hours.reduce((a, b) => (Math.abs(b.t - +t) < Math.abs(a.t - +t) ? b : a));
    return Math.abs(near.t - +t) < 5_400_000 ? near.c : null;
  };
}

export const loadConfig = (h: Hass) =>
  h.callWS<PlanetariumConfig>({ type: "roofless/config" });

/** Tell Home Assistant what the tour is doing, so lights can follow along. */
export const announce = (h: Hass | undefined, action: string, data: Record<string, unknown> = {}) =>
  h?.callWS({ type: "roofless/tour_event", action, ...data }).catch(() => undefined);
