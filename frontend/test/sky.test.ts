import assert from "node:assert/strict";
import { test } from "node:test";
import {
  apply, applyInverse, astro as A, bodyAltAz, bodyVector, cross, dot, fromAltAz,
  horizonMatrix, nightOf, noonSpan, norm, radec, separation, tonight, toAltAz,
  type Place, type Vec,
} from "../src/astro/sky.ts";
import { jupiterMoons } from "../src/astro/jupiter.ts";
import { STARS, starByName } from "../src/data/index.ts";
import { View } from "../src/sky/view.ts";
import { genitive, search } from "../src/sky/objects.ts";
import { findPlaces, parseCoordinates, zoneAt } from "../src/ui/places.ts";

const place = (name: string, latitude: number, longitude: number, timeZone: string): Place =>
  ({ name, latitude, longitude, elevation: 0, timeZone });
const dallas = place("Dallas", 32.78, -96.8, "America/Chicago");
const london = place("London", 51.5, -0.13, "Europe/London");

test("the Moon covers the Sun over Dallas on 8 April 2024", () => {
  const t = new Date("2024-04-08T18:42:00Z");
  assert.ok(separation(bodyVector("Sun", dallas, t).dir, bodyVector("Moon", dallas, t).dir) < 0.05);
});

test("our rotation agrees with the library's own horizon coordinates", () => {
  const t = new Date("2026-12-24T18:00:00Z"), o = new A.Observer(51.5, -0.13, 0);
  for (const b of ["Moon", "Saturn", "Venus"] as const) {
    const e = A.Equator(A.Body[b], t, o, true, true);
    const h = A.Horizon(t, o, e.ra, e.dec);
    const mine = bodyAltAz(b, london, t);
    assert.ok(Math.abs(mine.alt - h.altitude) < 0.01 && Math.abs(mine.az - h.azimuth) < 0.01, b);
  }
});

test("Polaris stands at the height of the latitude", () => {
  const h = apply(horizonMatrix(london, new Date("2027-03-01T22:00:00Z")), starByName("Polaris")!.v);
  assert.ok(Math.abs(toAltAz(h).alt - 51.5) < 0.8);
});

test("the star catalogue unpacks", () => {
  const sirius = starByName("Sirius")!;
  assert.equal(STARS[0], sirius);
  assert.ok(separation(sirius.v, radec(101.287, -16.716)) < 0.02);
  assert.ok(Math.abs(sirius.mag + 1.44) < 0.05);
  assert.ok(STARS.length > 8000);
});

test("the night runs noon to noon in the place's own time zone", () => {
  // Clocks go back in London on 25 October 2026, so that span is 25 hours.
  const [a, b] = noonSpan(new Date("2026-10-24T23:00:00Z"), "Europe/London");
  assert.equal(a.toISOString(), "2026-10-24T11:00:00.000Z");
  assert.equal(b.toISOString(), "2026-10-25T12:00:00.000Z");
  const n = nightOf(new Date("2026-12-24T18:00:00Z"), london);
  assert.equal(n.sunset!.toISOString().slice(0, 16), "2026-12-24T15:55");
});

test("in the morning, tonight means the coming night", () => {
  assert.equal(tonight(new Date("2026-12-24T09:30:00Z"), london).start.toISOString(), "2026-12-24T12:00:00.000Z");
  assert.equal(tonight(new Date("2026-12-24T03:00:00Z"), london).start.toISOString(), "2026-12-23T12:00:00.000Z");
});

test("the Moon keeps its face to us in the body frame used for painting", () => {
  for (let d = 0; d < 60; d += 3) {
    const t = new Date(Date.UTC(2026, 11, 1 + d));
    const ax = A.RotationAxis(A.Body.Moon, t);
    const n = norm([ax.north.x, ax.north.y, ax.north.z]);
    const ra = (ax.ra * 15 * Math.PI) / 180, w = (ax.spin * Math.PI) / 180;
    const node: Vec = [-Math.sin(ra), Math.cos(ra), 0], side = cross(n, node);
    const prime = [0, 1, 2].map((i) => node[i] * Math.cos(w) + side[i] * Math.sin(w)) as Vec;
    const g = A.GeoVector(A.Body.Moon, t, false);
    const toward = norm([-g.x, -g.y, -g.z]);
    assert.ok(separation(prime, toward) < 11, `libration on ${t.toISOString()}`);
  }
});

test("Jupiter's moons keep to their orbits", () => {
  for (let h = 0; h < 200; h += 7) {
    const [io, , , callisto] = jupiterMoons(new Date(Date.UTC(2026, 11, 24, h)));
    assert.ok(Math.abs(Math.hypot(io.x, io.y, io.z) - 5.9) < 0.15);
    assert.ok(Math.abs(Math.hypot(callisto.x, callisto.y, callisto.z) - 26.3) < 0.5);
    // Their orbits lie flat along Jupiter's equator.
    const t = new Date(Date.UTC(2026, 11, 24, h)), { north } = A.RotationAxis(A.Body.Jupiter, t);
    assert.ok(Math.abs(dot(io.v, norm([north.x, north.y, north.z]))) < 0.2);
  }
});

test("projecting and unprojecting returns the same direction", () => {
  const v = new View();
  Object.assign(v, { width: 1200, height: 800, az: 143, alt: 37, fov: 100 });
  v.inset = { left: 400, right: 0, top: 40, bottom: 100 };
  v.update();
  for (const at of [{ alt: 5, az: 120 }, { alt: 80, az: 300 }, { alt: 37, az: 143 }]) {
    const h = fromAltAz(at);
    const p = v.project(h)!;
    assert.ok(dot(v.unproject(...p), h) > 0.9999999);
  }
  // East is to the right when facing north.
  v.look({ az: 0, alt: 20 });
  assert.ok(v.project(fromAltAz({ alt: 20, az: 30 }))![0] > v.cx);
});

test("the inverse rotation undoes the rotation", () => {
  const m = horizonMatrix(dallas, new Date()), v = radec(200, -40);
  assert.ok(dot(applyInverse(m, apply(m, v)), v) > 0.99999999);
});

test("search finds things by every name", () => {
  const first = (q: string) => search(q)[0]?.name;
  assert.equal(first("jup"), "Jupiter");
  assert.equal(first("orion"), "Orion");
  assert.equal(first("m31"), "Andromeda Galaxy");
  assert.equal(first("messier 42"), "Orion Nebula");
  assert.equal(first("bootes"), "Boötes");
  assert.equal(first("betel"), "Betelgeuse");
  assert.equal(search("zzzz").length, 0);
  assert.equal(genitive("α CMa"), "Alpha Canis Majoris");
});

test("places are found by name and by coordinates", async () => {
  assert.deepEqual(parseCoordinates("-33.9, 151.2"), [-33.9, 151.2]);
  assert.deepEqual(parseCoordinates("33.9 S 151.2 E"), [-33.9, 151.2]);
  assert.deepEqual(parseCoordinates("40.7° N, 74° W"), [40.7, -74]);
  assert.equal(parseCoordinates("95, 10"), null);
  assert.equal(parseCoordinates("Paris"), null);
  assert.equal((await findPlaces("paris"))[0].timeZone, "Europe/Paris");
  assert.equal((await findPlaces("tromso"))[0].name, "Tromsø");
  assert.match((await findPlaces("portland, maine"))[0].note, /Maine/);
  const first = async (q: string) => {
    const f = (await findPlaces(q))[0];
    return f && `${f.name}; ${f.note}; ${f.timeZone}`;
  };
  const midland = "Midland; Michigan, USA; America/Detroit";
  assert.equal(await first("Midland, MI"), midland);
  assert.equal(await first("midland mi"), midland);
  assert.equal(await first("Midland Michigan"), midland);
  assert.match(String(await first("midland")), /Texas/);
  assert.ok((await findPlaces("midland")).some((f) => /Michigan/.test(f.note)));
  assert.match(String(await first("paris, tx")), /Texas/);
  assert.match(String(await first("toronto on")), /Ontario, Canada/);
  assert.match(String(await first("washington dc")), /District of Columbia/);
  assert.match(String(await first("saint louis")), /^St\. Louis; Missouri/);
  assert.match(String(await first("cologne")), /^Cologne; .*Germany/);
  assert.match(String(await first("koln")), /^Köln/);
  assert.match(String(await first("lviv")), /^Lviv/);
  assert.match(String(await first("new york")), /^New York/);
  assert.equal(await first("qqqqq"), undefined);
});

test("places are found by ZIP code", async () => {
  const [f] = await findPlaces("48640");
  assert.deepEqual([f.name, f.note, f.timeZone], ["Midland", "48640, Michigan, USA", "America/Detroit"]);
  assert.ok(Math.abs(f.latitude - 43.64) < 0.02 && Math.abs(f.longitude + 84.27) < 0.02);
  assert.equal((await findPlaces("02134"))[0].timeZone, "America/New_York");
  assert.equal((await findPlaces("48640-1234"))[0].name, "Midland");
  assert.equal((await findPlaces("99501"))[0].timeZone, "America/Anchorage");
  assert.equal((await findPlaces("85001"))[0].timeZone, "America/Phoenix");
  assert.equal((await findPlaces("00901"))[0].timeZone, "America/Puerto_Rico");
  assert.equal((await findPlaces("48640-1234", undefined)).length, 1);
  assert.ok((await findPlaces("486")).length > 3);
});

test("places are found by postal code, worldwide", async () => {
  const first = async (q: string, home = london) => {
    const f = (await findPlaces(q, home))[0];
    return f && `${f.name}; ${f.note}; ${f.timeZone}`;
  };
  const midland = place("Midland", 43.6, -84.2, "America/Detroit");
  // Spain has a 48640 too, so the one in the home country comes first.
  assert.match(String(await first("48640", midland)), /^Midland; 48640, Michigan/);
  assert.match(String(await first("48640", place("Bilbao", 43.3, -2.9, "Europe/Madrid"))), /Spain; Europe\/Madrid/);
  // Beverly Hills, though Mexico's 90210 is nearer.
  assert.match(String(await first("90210", midland)), /^Beverly Hills/);
  assert.match(String(await first("48640, spain", midland)), /Spain/);
  assert.match(String(await first("48640 mi")), /^Midland; .*Michigan/);
  for (const q of ["SW1A 1AA", "sw1a1aa", "SW1A", "uk sw1a 1aa", "SW1A 1AA London"])
    assert.match(String(await first(q)), /SW1A.*England, UK; Europe\/London/i, q);
  assert.match(String(await first("M1 1AE")), /Manchester/);
  assert.match(String(await first("10115 Berlin", midland)), /10115, .*Germany/);
  assert.match(String(await first("D-80331", midland)), /^(Munich|München).*80331.*Germany/);
  assert.match(String(await first("75001 paris", midland)), /France/);
  assert.match(String(await first("100-0001", midland)), /Japan; Asia\/Tokyo/);
  assert.match(String(await first("K1A 0B1", midland)), /Ottawa.*Ontario, Canada/);
  assert.match(String(await first("1012 AB", midland)), /Amsterdam.*Netherlands/);
  assert.match(String(await first("110001 india", midland)), /Delhi.*India/);
  assert.match(String(await first("2000 australia")), /Australia; Australia\/Sydney/);
  assert.match(String(await first("01310-100", midland)), /São Paulo.*Brazil/);
  assert.match(String(await first("LV-1050", midland)), /R[iī]ga.*Latvia/);
  assert.match(String(await first("D02 X285", midland)), /Dublin.*Ireland/);
  assert.match(String(await first("018956 singapore", midland)), /Singapore/);
  assert.match(String(await first("1250-096", midland)), /Portugal; Europe\/Lisbon/);
  // A number in a town's name is not a code.
  assert.match(String(await first("100 mile house")), /^100 Mile House; .*Canada/);
});

test("coordinates are named after the town they are in", async () => {
  assert.deepEqual(parseCoordinates("(43.6156, \u221284.2472)"), [43.6156, -84.2472]);
  const [lat, lon] = parseCoordinates(`43°36'56"N 84°14'50"W`)!;
  assert.ok(Math.abs(lat - 43.6156) < 1e-3 && Math.abs(lon + 84.2472) < 1e-3);
  const [f] = await findPlaces("43.6156, -84.2472");
  assert.deepEqual([f.name, f.timeZone, f.latitude], ["Midland", "America/Detroit", 43.6156]);
  assert.match((await findPlaces("-45, -120"))[0].name, /^45\.0° S/);
  assert.equal(await zoneAt(-33.9, 151.2), "Australia/Sydney");
  assert.equal(await zoneAt(-45, -120), "Etc/GMT+8");
});
