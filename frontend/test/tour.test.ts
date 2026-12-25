import assert from "node:assert/strict";
import { test } from "node:test";
import { altAzOf, bodyVector, nightOf, type Place, type Vec } from "../src/astro/sky.ts";
import { SHOWERS } from "../src/tour/content.ts";
import { activeShower, daysToPeak, lunarEclipse } from "../src/tour/events.ts";
import { planTour, terminatorFeature, type Gear, type TourOptions } from "../src/tour/plan.ts";
import { height, phaseName } from "../src/tour/words.ts";

const place = (name: string, latitude: number, longitude: number, timeZone: string): Place =>
  ({ name, latitude, longitude, elevation: 0, timeZone });
const PLACES = [
  place("Denver", 39.7, -105, "America/Denver"),
  place("Sydney", -33.9, 151.2, "Australia/Sydney"),
  place("Quito", -0.2, -78.5, "America/Guayaquil"),
  place("Tromsø", 69.6, 18.9, "Europe/Oslo"),
  place("Glasgow", 55.9, -4.3, "Europe/London"),
  place("Kiritimati", 1.9, -157.4, "Pacific/Kiritimati"),
  place("North Pole", 89.99, 0, "UTC"),
  place("South Pole", -89.99, 0, "UTC"),
];
const plan = (p: Place, now: Date, o: Partial<TourOptions> = {}) =>
  planTour({
    place: p, now, gear: "eyes", site: "suburb", length: "full",
    format: { timeZone: p.timeZone, locale: "en-GB", hour12: false, miles: false }, ...o,
  });

test("every tour, anywhere and any time, only shows what is up", () => {
  const gears: Gear[] = ["eyes", "binoculars", "telescope"];
  let tours = 0;
  for (const p of PLACES)
    for (let d = 0; d < 365; d += 23) {
      const now = new Date(Date.UTC(2027, 0, 1 + d, (d * 7) % 24));
      const t = plan(p, now, { gear: gears[tours % 3], length: tours % 2 ? "short" : "full" });
      const tag = `${p.name} ${now.toISOString()}`;
      tours++;
      assert.ok(t.stops.length >= 3, `${tag}: has something to show`);
      assert.ok(t.stops.length <= 20, `${tag}: is not endless`);
      const ids = t.stops.map((s) => s.id);
      assert.equal(new Set(ids).size, ids.length, `${tag}: no repeats in ${ids}`);
      let last = 0;
      for (const s of t.stops) {
        const words = [s.title, s.kind, s.where, ...s.text, ...s.facts.flat(), ...(s.coming ?? []).map((c) => c.text)].join(" ");
        assert.doesNotMatch(words, /undefined|NaN|Invalid|null|\[object/, `${tag} ${s.id}: ${words}`);
        const v: Vec = typeof s.target === "string" ? bodyVector(s.target, p, s.time).dir : s.target;
        assert.ok(altAzOf(v, p, s.time).alt > 0, `${tag}: ${s.id} is above the horizon`);
        assert.ok(+s.time >= +t.night.start && +s.time <= +t.night.end, `${tag}: ${s.id} is tonight`);
        assert.ok(+s.time >= +now - 1000, `${tag}: ${s.id} is not already over`);
        if (s.id !== "opening") {
          assert.ok(+s.time >= last, `${tag}: ${s.id} never goes back in time`);
          last = +s.time;
        }
      }
    }
  assert.ok(tours > 100);
});

test("a later start is honoured and kept within the dark", () => {
  const now = new Date("2026-12-24T18:00:00Z");
  const nine = new Date("2026-12-25T04:00:00Z");
  const t = plan(PLACES[0], now, { startAt: nine });
  assert.equal(+t.start, +nine);
  assert.ok(t.stops.some((s) => s.id === "Ori"), "Orion is up by nine");
  const noon = plan(PLACES[0], now, { startAt: new Date("2026-12-25T19:00:00Z") });
  assert.ok(+noon.start < +noon.window[1]);
});

test("the midnight sun is owned up to", () => {
  const t = plan(PLACES[3], new Date("2027-06-20T12:00:00Z"));
  assert.ok(t.bright);
  assert.match(t.stops[0].text[0], /does not set/);
});

test("meteor showers peak on their usual dates", () => {
  const peaks: Record<string, string> = {
    Quadrantids: "2027-01-03", Lyrids: "2027-04-22", Perseids: "2027-08-13",
    Orionids: "2027-10-21", Leonids: "2027-11-18", Geminids: "2027-12-14", Ursids: "2027-12-22",
  };
  for (const [name, date] of Object.entries(peaks)) {
    const s = SHOWERS.find((x) => x.name === name)!;
    assert.ok(Math.abs(daysToPeak(s, new Date(`${date}T12:00:00Z`))) < 1.3, name);
  }
  assert.equal(activeShower(new Date("2027-08-12T22:00:00Z"))?.shower.name, "Perseids");
  assert.equal(activeShower(new Date("2027-03-01T22:00:00Z")), null);
});

test("lunar eclipses are announced where they can be seen", () => {
  // Partial eclipse of 28 August 2026, deepest at 04:13 UTC.
  const see = (p: Place, t: string) => lunarEclipse(nightOf(new Date(t), p), p);
  assert.equal(see(PLACES[0], "2026-08-28T03:00:00Z")?.kind, "partial");
  assert.equal(see(PLACES[1], "2026-08-28T03:00:00Z"), null);
  const t = plan(PLACES[0], new Date("2026-08-27T20:00:00Z"));
  assert.ok(t.stops.some((s) => s.id === "eclipse"));
});

test("cloud cover reaches the opening", () => {
  const t = plan(PLACES[0], new Date("2026-12-24T18:00:00Z"), { cloud: () => 95 });
  assert.match(t.stops[0].text.join(" "), /cloudy/);
});

test("wording", () => {
  assert.equal(height(31), "about three fists above the horizon");
  assert.equal(height(12), "about one fist above the horizon");
  assert.equal(phaseName(180), "Full Moon");
  assert.equal(phaseName(90), "First quarter");
  // At first quarter the Sun is rising near the Moon's centre line.
  assert.match(terminatorFeature(90)!, /Apennines|Haemus/);
  assert.equal(terminatorFeature(180), null);
});

test("planning is quick enough to do on a tablet", () => {
  const a = performance.now();
  plan(PLACES[0], new Date("2026-12-24T18:00:00Z"));
  assert.ok(performance.now() - a < 1500);
});

test("the tour opens the way it is told to face", () => {
  for (const [facing, word] of [[0, "north"], [90, "east"], [180, "south"], [270, "west"]] as const) {
    const t = plan(PLACES[0], new Date("2026-12-26T18:00:00Z"), { facing });
    const s = t.stops[0];
    const { az } = altAzOf(s.target as Vec, PLACES[0], s.time);
    assert.ok(Math.abs(((az - facing + 540) % 360) - 180) < 0.01);
    assert.equal(s.where, `Face ${word} to begin.`);
  }
});
