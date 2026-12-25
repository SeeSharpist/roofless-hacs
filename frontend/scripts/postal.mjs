// Postal codes of the world, from GeoNames (CC BY 4.0) by way of a repository
// that republishes them as plain files. Returns blocks of text, one a country.
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";

const REPO = "https://github.com/zauberware/postal-codes-json-xml-csv";
const COMMIT = "b10e9ee35a8ed552cb19733b71b047a2185a5a12";

// The United States and its postal territories keep place names of their own,
// see zips.gz. The Emirates number buildings rather than districts.
const SKIP = new Set(["US", "PR", "VI", "AE"]);

const git = (dir, ...args) =>
  execFileSync("git", ["-C", dir, "-c", "gc.auto=0", ...args], { stdio: ["ignore", "ignore", "inherit"] });

function* rowsOf(csv) {
  let row = [], cell = "", quoted = false;
  for (let i = 0; i < csv.length; i++) {
    const c = csv[i];
    if (quoted) {
      if (c !== '"') cell += c;
      else if (csv[i + 1] === '"') (cell += c), i++;
      else quoted = false;
    } else if (c === '"') quoted = true;
    else if (c === ",") row.push(cell), (cell = "");
    else if (c === "\n") {
      row.push(cell);
      yield row;
      (row = []), (cell = "");
    } else if (c !== "\r") cell += c;
  }
}

/** Fetch the files into a cache folder, then pack the countries we know. */
export function postalCodes(cache, countries) {
  if (!existsSync(join(cache, "data"))) {
    execFileSync("git", ["init", "-q", cache]);
    git(cache, "fetch", "-q", "--depth", "1", REPO, COMMIT);
    git(cache, "checkout", "-q", "FETCH_HEAD", "--", "data");
  }
  let codes = 0, kept = 0;
  const blocks = [];
  for (const file of readdirSync(join(cache, "data")).filter((f) => /^[A-Z]{2}\.zip$/.test(f)).sort()) {
    const country = file.slice(0, 2);
    if (SKIP.has(country) || !countries.has(country)) continue;
    const csv = execFileSync("unzip", ["-p", join(cache, "data", file), "*.csv"], { maxBuffer: 1 << 28 });
    const spots = new Map();
    let col;
    for (const r of rowsOf(csv.toString("utf8"))) {
      col ??= Object.fromEntries(r.map((name, i) => [name.replace(/^\uFEFF/, ""), i]));
      const lat = parseFloat(r[col.latitude]), lon = parseFloat(r[col.longitude]);
      if (!Number.isFinite(lat) || !Number.isFinite(lon) || (!lat && !lon)) continue;
      let code = r[col.zipcode].toUpperCase().replace(/[\s-]/g, "");
      // French mail codes carry on with "CEDEX 07" and the like.
      code = code.match(/^\d{4,}/)?.[0] ?? code;
      // LV5101 and L4968 only repeat the country.
      if (/^[A-Z]{1,2}\d{3,}$/.test(code)) code = code.replace(/^[A-Z]+/, "");
      if (!/\d/.test(code) && country !== "MT") continue;
      spots.has(code) ? spots.get(code).push([lat, lon]) : spots.set(code, [[lat, lon]]);
    }
    const sorted = [...spots.keys()].sort();
    if (!sorted.length) continue;
    codes += sorted.length;
    const digits = sorted.every((c) => /^\d+$/.test(c));
    const full = sorted.reduce((n, c) => Math.max(n, c.length), 0);
    // Where neighbouring codes sit close together, their shared start will do.
    const least = !digits ? 99 : full > 5 ? 3 : full > 4 ? 4 : 99;
    const out = [];
    const middle = (list) => {
      const pts = list.flatMap((c) => spots.get(c));
      const lat = pts.reduce((s, p) => s + p[0], 0) / pts.length;
      const lon = pts.reduce((s, p) => s + p[1], 0) / pts.length;
      const shrink = Math.cos((lat * Math.PI) / 180);
      return { lat, lon, spread: pts.reduce((s, p) => Math.max(s, Math.hypot(p[0] - lat, (p[1] - lon) * shrink)), 0) };
    };
    const walk = (list, n) => {
      const m = middle(list);
      const enough = n < full && list.length >= Math.min(5, 10 ** (full - n) / 2);
      if (n >= least && enough && m.spread < 0.06) return out.push([list[0].slice(0, n), m]);
      if (list.length === 1 || n >= full) return list.forEach((c) => out.push([c, middle([c])]));
      const next = new Map();
      for (const c of list) {
        const k = c.slice(0, n + 1);
        next.has(k) ? next.get(k).push(c) : next.set(k, [c]);
      }
      for (const l of next.values()) l[0].length <= n ? l.forEach((c) => out.push([c, middle([c])])) : walk(l, n + 1);
    };
    walk(sorted, 0);
    out.sort(([a], [b]) => (a < b ? -1 : 1));
    kept += out.length;
    // Each code as the count of characters it shares with the last, then the rest.
    let last = "", y = 0, x = 0;
    const cs = [], ys = [], xs = [];
    for (const [c, m] of out) {
      let n = 0;
      while (n < c.length && c[n] === last[n]) n++;
      const lat = Math.round(m.lat * 100), lon = Math.round(m.lon * 100);
      cs.push(n + c.slice(n)), ys.push(lat - y), xs.push(lon - x);
      (last = c), (y = lat), (x = lon);
    }
    blocks.push([`${country} ${full}`, cs.join(" "), ys.join(" "), xs.join(" ")].join("\n"));
  }
  console.log(codes, "postal codes in", blocks.length, "countries, as", kept, "entries");
  return blocks.join("\n");
}
