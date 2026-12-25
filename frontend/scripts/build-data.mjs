// Packs the d3-celestial catalogues (BSD-3-Clause, see custom_components/roofless/NOTICE.md) into the
// compact files the frontend bundles. Only needed when the catalogues or the
// selection below change: the output in src/data is committed.
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { createCanvas } from "@napi-rs/canvas";
import { geoEquirectangular, geoPath } from "d3-geo";
import { postalCodes } from "./postal.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const src = join(
  dirname(createRequire(import.meta.url).resolve("d3-celestial/package.json")),
  "data",
);
const out = join(here, "../src/data");
const read = (f) => JSON.parse(readFileSync(join(src, f), "utf8"));
const save = (f, d) => {
  const s = JSON.stringify(d);
  writeFileSync(join(out, f), s + "\n");
  console.log(f, (s.length / 1024).toFixed(1) + " KB");
};
const ra = (lon) => +(((lon % 360) + 360) % 360).toFixed(3);
const pt = ([lon, lat]) => [ra(lon), +lat.toFixed(3)];

// --- Stars -----------------------------------------------------------------
// 6 bytes a star: RA u16, Dec i16, magnitude u8 (0.04 steps from -2), B-V u8.
const MAG_LIMIT = 6.6;
const stars = read("stars.8.json")
  .features.map((f) => ({
    id: f.id,
    ra: ra(f.geometry.coordinates[0]),
    dec: f.geometry.coordinates[1],
    mag: f.properties.mag,
    bv: parseFloat(f.properties.bv) || 0,
  }))
  .filter((s) => s.mag <= MAG_LIMIT)
  .sort((a, b) => a.mag - b.mag);
const buf = Buffer.alloc(stars.length * 6);
stars.forEach((s, i) => {
  buf.writeUInt16LE(Math.round((s.ra / 360) * 65536) % 65536, i * 6);
  buf.writeInt16LE(Math.round((s.dec / 90) * 32767), i * 6 + 2);
  buf.writeUInt8(Math.max(0, Math.round((s.mag + 2) / 0.04)), i * 6 + 4);
  buf.writeUInt8(
    Math.max(0, Math.min(255, Math.round((s.bv + 0.5) * 100))),
    i * 6 + 5,
  );
});
const names = read("starnames.json");
const labels = [];
stars.forEach((s, i) => {
  const n = names[s.id];
  if (!n) return;
  const desig = n.bayer || n.flam;
  if (!n.name && (!desig || s.mag > 5.2)) return;
  labels.push([i, n.name || "", desig ? `${desig} ${n.c}` : ""]);
});
save("stars.json", {
  count: stars.length,
  packed: buf.toString("base64"),
  names: labels,
});

// --- Constellations and asterisms ------------------------------------------
const lines = Object.fromEntries(
  read("constellations.lines.json").features.map((f) => [f.id, f]),
);
const cons = {};
for (const f of read("constellations.json").features) {
  // Serpens is listed as two halves (Ser1, Ser2): keep one entry, both figures.
  const id = f.id.slice(0, 3);
  const line = (lines[f.id]?.geometry.coordinates ?? []).map((l) => l.map(pt));
  if (cons[id]) {
    cons[id].lines.push(...line);
    continue;
  }
  cons[id] = {
    name: f.properties.name,
    gen: f.properties.gen,
    en: f.properties.en,
    rank: +f.properties.rank,
    at: pt(f.geometry.coordinates),
    lines: line,
  };
}
const asterisms = {};
for (const f of read("asterisms.json").features) {
  if (+f.properties.p > 4) continue;
  const line = f.geometry.coordinates.map((l) => l.map(pt));
  if (asterisms[f.id]) asterisms[f.id].lines.push(...line);
  else asterisms[f.id] = { name: f.properties.n, lines: line };
}
save("figures.json", { constellations: cons, asterisms });

// --- Deep sky --------------------------------------------------------------
const dso = [];
const RENAME = {
  M7: "Ptolemy Cluster", M13: "Hercules Cluster", M24: "Sagittarius Star Cloud",
  M31: "Andromeda Galaxy", M33: "Triangulum Galaxy", M44: "Beehive Cluster",
  M51: "Whirlpool Galaxy", M73: "", M81: "Bode's Galaxy", M94: "Cat's Eye Galaxy",
  M101: "Pinwheel Galaxy", M102: "Spindle Galaxy", M104: "Sombrero Galaxy",
};
const size = (dim) => {
  const [a] = String(dim || "5").split("x");
  return +a || 5;
};
for (const f of read("messier.json").features) {
  const p = f.properties;
  dso.push([p.name, RENAME[p.name] ?? p.alt ?? "", p.type, p.mag, size(p.dim), ...pt(f.geometry.coordinates)]);
}
// Showpieces that Messier missed or could not see. Positions J2000.
dso.push(
  ["C 14", "Double Cluster", "oc", 4.3, 60, 34.96, 57.13],
  ["C 41", "Hyades", "oc", 0.5, 330, 66.75, 15.87],
  ["Mel 111", "Coma Star Cluster", "oc", 1.8, 275, 186.3, 26.0],
  ["Mel 20", "Alpha Persei Cluster", "oc", 1.2, 185, 51.6, 49.2],
  ["NGC 7000", "North America Nebula", "en", 4, 120, 314.7, 44.33],
  ["NGC 7789", "Caroline's Rose", "oc", 6.7, 16, 359.35, 56.71],
  ["NGC 253", "Sculptor Galaxy", "s", 7.1, 27, 11.89, -25.29],
  ["LMC", "Large Magellanic Cloud", "i", 0.9, 640, 80.9, -69.75],
  ["SMC", "Small Magellanic Cloud", "i", 2.7, 320, 13.19, -72.83],
  ["NGC 104", "47 Tucanae", "gc", 4.0, 31, 6.02, -72.08],
  ["NGC 5139", "Omega Centauri", "gc", 3.7, 36, 201.7, -47.48],
  ["NGC 3372", "Carina Nebula", "en", 1, 120, 161.27, -59.87],
  ["NGC 4755", "Jewel Box", "oc", 4.2, 10, 193.4, -60.36],
  ["IC 2602", "Southern Pleiades", "oc", 1.9, 50, 160.74, -64.4],
  ["NGC 3532", "Wishing Well Cluster", "oc", 3.0, 55, 166.4, -58.75],
  ["NGC 6231", "Northern Jewel Box", "oc", 2.6, 15, 253.54, -41.83],
  ["NGC 2070", "Tarantula Nebula", "en", 5, 40, 84.68, -69.1],
  ["NGC 5128", "Centaurus A", "e", 6.8, 26, 201.37, -43.02],
  ["Cr 399", "Coathanger", "oc", 3.6, 60, 291.35, 20.18],
);
save("deepsky.json", dso);

// --- Milky Way -------------------------------------------------------------
// The catalogue's nested brightness contours, drawn as one blurred grey map in
// equatorial coordinates (RA runs left to right, Dec +90 at the top).
const W = 1024, H = 512;
const canvas = createCanvas(W, H);
const ctx = canvas.getContext("2d");
ctx.fillStyle = "#000";
ctx.fillRect(0, 0, W, H);
const proj = geoEquirectangular()
  .rotate([180, 0])
  .scale(W / (2 * Math.PI))
  .translate([W / 2, H / 2])
  .precision(0.3);
const path = geoPath(proj, ctx);
const layers = read("mw.json").features;
layers.forEach((f, i) => {
  ctx.beginPath();
  path(f);
  const v = Math.round(((i + 1) / layers.length) * 255);
  ctx.fillStyle = `rgb(${v},${v},${v})`;
  ctx.fill();
});
const px = ctx.getImageData(0, 0, W, H).data;
let grey = Float32Array.from({ length: W * H }, (_, i) => px[i * 4]);
// Three box blurs approximate a gaussian; RA wraps, and the horizontal radius
// widens towards the poles so the blur stays round on the sky.
const blur = (g, r) => {
  const a = new Float32Array(W * H), b = new Float32Array(W * H);
  for (let y = 0; y < H; y++) {
    const c = Math.cos(((y + 0.5) / H - 0.5) * Math.PI);
    const rx = Math.min(W / 4, Math.round(r / Math.max(c, 0.02)));
    let s = 0;
    for (let k = -rx; k <= rx; k++) s += g[y * W + ((k + W) % W)];
    for (let x = 0; x < W; x++) {
      a[y * W + x] = s / (2 * rx + 1);
      s += g[y * W + ((x + rx + 1) % W)] - g[y * W + ((x - rx + W) % W)];
    }
  }
  for (let x = 0; x < W; x++)
    for (let y = 0; y < H; y++) {
      let s = 0, n = 0;
      for (let k = Math.max(0, y - r); k <= Math.min(H - 1, y + r); k++)
        (s += a[k * W + x]), n++;
      b[y * W + x] = s / n;
    }
  return b;
};
for (let i = 0; i < 3; i++) grey = blur(grey, 5);
const img = ctx.createImageData(W, H);
grey.forEach((v, i) => {
  img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v;
  img.data[i * 4 + 3] = 255;
});
ctx.putImageData(img, 0, 0);
const webp = canvas.toBuffer("image/webp", 80);
writeFileSync(join(out, "milkyway.webp"), webp);
console.log("milkyway.webp", (webp.length / 1024).toFixed(1) + " KB");

// --- Places ----------------------------------------------------------------
// Towns of 1,000 people or more, and US ZIP codes, from GeoNames (CC BY 4.0).
// Second names, such as Cologne for Köln, come from city-timezones, and
// those of Puerto Rico and the Virgin Islands from the US Census. Biggest first, so that the first
// match is the likely one. Columns are packed as text, then compressed.
const require = createRequire(import.meta.url);
const table = (p) => readFileSync(join(here, "../node_modules", p), "utf8").trimEnd().split("\n").map((l) => l.split("\t"));
const index = () => {
  const map = new Map();
  const at = (v) => map.get(v) ?? (map.set(v, map.size), map.size - 1);
  return Object.assign(at, { list: () => [...map.keys()] });
};
const fold = (s) => s.normalize("NFD").replace(/[^\p{L}\p{N}]/gu, "").toLowerCase();
const near = (a, b) =>
  Math.abs(a.lat - b.lat) < 0.35 && Math.abs(a.lon - b.lon) * Math.cos((a.lat * Math.PI) / 180) < 0.35;

const states = new Map(require("cities.json/admin1.json").map((a) => [a.code, a.name]));
const countryName = new Intl.DisplayNames("en", { type: "region" });
const towns = table("cities-with-1000/cities1000.txt")
  // PPLX is a neighbourhood, PPLQ and the like are abandoned.
  .filter((r) => r[17] && !["PPLX", "PPLQ", "PPLH", "PPLW"].includes(r[7]))
  .map((r) => ({
    name: r[1], other: "", lat: +r[4], lon: +r[5], kind: r[7], country: r[8],
    region: `${r[8]}.${r[10]}`, pop: +r[14], zone: r[17], spellings: `,${r[3]},`,
  }))
  .sort((a, b) => b.pop - a.pop);

const cells = new Map();
const cell = (lat, lon) => `${Math.floor(lat)},${Math.floor(lon)}`;
for (const t of towns) {
  const k = cell(t.lat, t.lon);
  cells.has(k) ? cells.get(k).push(t) : cells.set(k, [t]);
}
const around = ({ lat, lon }) =>
  [-1, 0, 1].flatMap((y) => [-1, 0, 1].flatMap((x) => cells.get(cell(lat + y, lon + x)) ?? []));
for (const c of require("city-timezones").cityMapping) {
  const here = { lat: c.lat, lon: c.lng };
  const t = around(here)
    .filter((t) => t.country === c.iso2 && near(here, t) && t.spellings.includes(`,${c.city},`))
    .sort((a, b) => b.pop - a.pop)[0];
  if (t && fold(t.name) !== fold(c.city)) t.other = c.city;
}

const zones = index(), regions = index();
// How people shorten them, where GeoNames uses numbers instead.
const SHORT = {
  Alberta: "AB", "British Columbia": "BC", Manitoba: "MB", "New Brunswick": "NB", "Newfoundland and Labrador": "NL",
  "Nova Scotia": "NS", Ontario: "ON", "Prince Edward Island": "PE", Quebec: "QC", Saskatchewan: "SK", Yukon: "YT",
  "Northwest Territories": "NT", Nunavut: "NU",
  "New South Wales": "NSW", Victoria: "VIC", Queensland: "QLD", "South Australia": "SA", "Western Australia": "WA",
  Tasmania: "TAS", "Australian Capital Territory": "ACT", "Northern Territory": "NT",
};
const regionOf = (country, code) => {
  const name = states.get(code) ?? "";
  const short = country === "US" ? code.slice(3) : ["CA", "AU"].includes(country) ? (SHORT[name] ?? "") : "";
  return regions([name, short, country].join("|"));
};
const row = (t) =>
  [t.name, t.other, regionOf(t.country, t.region), Math.round(t.lat * 100), Math.round(t.lon * 100), zones(t.zone)].join("\t");

// The larger towns alone are enough to tell the time zone of a place, as long
// as every zone of every country has a few.
const count = {};
const major = [], minor = [];
for (const t of towns) {
  const k = t.country + t.zone;
  count[k] = (count[k] ?? 0) + 1;
  (t.pop >= 15000 || t.kind === "PPLC" || count[k] <= 3 ? major : minor).push(t);
}
const nearest = (p) => {
  let best = 9, found;
  for (const t of around(p)) {
    const d = Math.hypot(t.lat - p.lat, (t.lon - p.lon) * Math.cos((p.lat * Math.PI) / 180));
    if (d < best) (best = d), (found = t);
  }
  return found;
};
const zips = new Map();
for (const r of table("zipcodes-us/data/US.txt")) {
  const p = { lat: +r[9], lon: +r[10] };
  // Military and diplomatic mail has no place of its own.
  if (!states.has(`US.${r[4]}`) || zips.has(r[1]) || (!p.lat && !p.lon)) continue;
  zips.set(r[1], { name: r[2], other: "", ...p, country: "US", region: `US.${r[4]}`, zone: nearest(p)?.zone });
}
for (const { zipCode, latitude: lat, longitude: lon } of require("us-zips/array.js")) {
  const t = zipCode < "01000" && !zips.has(zipCode) && nearest({ lat, lon });
  if (t) zips.set(zipCode, { ...t, lat, lon });
}
// Remote Alaska: the nearest town may be more than a degree away.
for (const z of zips.values()) z.zone ??= z.region === "US.AK" ? "America/Anchorage" : undefined;
for (const [z, t] of zips) if (!t.zone) console.log("no zone for ZIP", z, t.name), zips.delete(z);
const zipRows = [...zips].sort(([a], [b]) => (a < b ? -1 : 1)).map(([z, t]) => `${z}\t${row(t)}`);

const pack = (f, d) => {
  const z = gzipSync(d, { level: 9 });
  z[9] = 255; // The operating system byte, so that every machine writes the same file.
  writeFileSync(join(out, "packed", f), z);
  console.log(f, (z.length / 1024).toFixed(1) + " KB");
};
pack("towns-major.gz", major.map(row).join("\n"));
pack("towns-minor.gz", minor.map(row).join("\n"));
pack("zips.gz", zipRows.join("\n"));
pack("postal.gz", postalCodes(join(here, "../.postal"), new Set(towns.map((t) => t.country))));
save("places.json", {
  zones: zones.list(),
  regions: regions.list().map((r) => r.split("|")),
  countries: Object.fromEntries(
    [...new Set(towns.map((t) => t.country))].sort().map((c) => [c, { US: "USA", GB: "UK" }[c] ?? countryName.of(c)]),
  ),
});
console.log(major.length, "larger towns,", minor.length, "smaller,", zipRows.length, "ZIP codes");
