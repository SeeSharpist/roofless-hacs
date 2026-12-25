// Turns a place, a night and what the visitor brought into a running order.
import {
  DAY, HOUR, PLANETS, SITE_LIMIT, altAzOf, angularRadius, astro as A, auToKm,
  apply, bodyAltAz, bodyVector, clamp, dot, constellationAt, extinction,
  limitingMagnitude, magnitudeOf, moonAge, moonLit, radec, riseSet,
  separation, norm, tonight, fromAltAz, applyInverse, horizonMatrix,
  type BodyId, type Night, type Place, type SkyQuality, type Vec,
} from "../astro/sky.ts";
import { jupiterMoons } from "../astro/jupiter.ts";
import {
  ASTERISM_FIGURES, CONSTELLATION_FIGURES, DEEP_SKY_OBJECTS, DEEP_TYPES,
  STARS, starByName,
} from "../data/index.ts";
import {
  ALBIREO, ASTERISMS, CONSTELLATIONS, DEEP_SKY, MOON_FEATURES, PLANET_NOTES,
} from "./content.ts";
import {
  activeShower, lunarEclipse, meteorRate, pairs, upcoming, type Upcoming,
} from "./events.ts";
import {
  capital, compass, date, distance, lightTime, list, phaseName, signed,
  the, time, where, words, type Format,
} from "./words.ts";

export type Gear = "eyes" | "binoculars" | "telescope";
export type Length = "short" | "full";

export interface TourOptions {
  place: Place;
  now: Date;
  gear: Gear;
  site: SkyQuality;
  length: Length;
  format: Format;
  /** Plan this night instead of the coming one. */
  night?: Night;
  /** Begin at this time instead of nightfall, kept within the dark hours. */
  startAt?: Date;
  /** Open facing this way, in degrees from north, instead of the best part of the sky. */
  facing?: number;
  /** Forecast cloud cover in percent for the start of the tour. */
  cloud?: (t: Date) => number | null;
}

export interface Stop {
  id: string;
  title: string;
  /** What it is, in a few words. */
  kind: string;
  /** The sky is set to this moment for the stop. */
  time: Date;
  /** Direction to centre on, J2000, or a body to follow. */
  target: Vec | BodyId;
  /** Field of view in degrees. */
  fov: number;
  /** One sentence on where to look. */
  where: string;
  text: string[];
  facts: [string, string][];
  constellations?: string[];
  asterism?: string;
  /** Point the arrow at the target. */
  point: boolean;
  /** Show this body in the eyepiece view. */
  eyepiece?: BodyId;
  /** Meteor shower radiant to animate. */
  radiant?: Vec;
  coming?: Upcoming[];
}

export interface Tour {
  night: Night;
  /** When the main part of the tour is set. */
  start: Date;
  /** Earliest and latest start that still has a dark sky. */
  window: [Date, Date];
  /** The Sun never gets low enough for stars. */
  bright: boolean;
  /** One line on what is up. */
  summary: string;
  stops: Stop[];
  cloud: number | null;
}

const NEEDS: Record<Gear, 0 | 1 | 2> = { eyes: 0, binoculars: 1, telescope: 2 };
const NAKED: BodyId[] = ["Mercury", "Venus", "Mars", "Jupiter", "Saturn"];
const at = (t: Date, ms: number) => new Date(+t + ms);

export function planTour(o: TourOptions): Tour {
  const { place: p, format: f, gear, site } = o;
  const night = o.night ?? tonight(o.now, p);
  const bright = night.darkestSun > -5;
  const dusk =
    night.nautical ?? (night.darkestSun <= -12 ? night.start : night.darkest);
  const dawn = bright ? dusk : (night.nauticalEnd ?? night.end);
  // Begin at nightfall, or right away if it is already dark.
  const dark = o.now > dusk && o.now < dawn;
  const first = dark ? o.now : dusk;
  const start = new Date(
    clamp(+(o.startAt ?? first), +first, Math.max(+first, +dawn - HOUR / 2)),
  );
  const live = dark && +start - +first < HOUR / 6;
  const cloud = o.cloud?.(start) ?? null;

  const sunAt = (t: Date) => (bright ? -30 : bodyAltAz("Sun", p, t).alt);
  const limitAt = (t: Date) =>
    limitingMagnitude(site, sunAt(t), bodyAltAz("Moon", p, t).alt, moonLit(t));
  const seen = (id: BodyId, t: Date, margin = 0) => {
    const { alt } = bodyAltAz(id, p, t);
    const reach = gear === "eyes" ? 0 : gear === "binoculars" ? 3.5 : 6;
    const limit = limitAt(t) + (NAKED.includes(id) ? 0 : reach);
    return alt > 5 && magnitudeOf(id, t) + extinction(alt) < limit - margin;
  };
  const limit = limitAt(start);

  const clock = (d: Date) => time(d, f);
  const evening: Stop[] = [];
  const later: Stop[] = [];
  const candidates: BodyId[] =
    gear === "eyes" ? NAKED : [...NAKED, "Uranus", "Neptune"];

  // --- Moon ------------------------------------------------------------------
  const moonStop = (t: Date): Stop => {
    const { alt, az } = bodyAltAz("Moon", p, t);
    const { dir, dist } = bodyVector("Moon", p, t);
    const age = moonAge(t);
    const lit = Math.round(moonLit(t) * 100);
    const km = auToKm(dist);
    const name = phaseName(age);
    const text: string[] = [];
    if (Math.abs(age - 180) < 16) {
      const when = name === "Full Moon" ? "is full"
        : age > 180 ? "was full last night" : "will be full tomorrow night";
      text.push(
        `The Moon ${when}. The Sun is almost directly behind us and lights its whole face. ${fullMoonName(t, p)}`.trim(),
      );
      if (km < 361_500)
        text.push(
          `This is one of the closest full Moons of the year, only ${distance(km, f)} away. The average is ${distance(384_400, f)}.`,
        );
      text.push(
        gear === "eyes"
          ? "The dark patches are plains of old lava. Early astronomers took them for seas, and the names have stuck."
          : "With no shadows, craters are hard to see tonight. Look instead for the bright rays splashed out from Tycho, in the south.",
      );
    } else {
      const waxing = age < 180;
      text.push(
        `${lit}% of the face we see is sunlit, and the lit part is ${waxing ? "growing" : "shrinking"} night by night.`,
      );
      if (age < 60 || age > 300)
        text.push(
          "Look at the dark part too. That dim glow is earthshine: sunlight that bounced off our own oceans and clouds first.",
        );
      const feature = terminatorFeature(age);
      if (feature)
        text.push(
          `${gear === "eyes" ? "If you have binoculars, follow" : "Follow"} the line between light and dark, where the shadows are longest. ${waxing ? "The Sun is just coming up on" : "The Sun is setting on"} ${feature}.`,
        );
    }
    const rs = riseSet("Moon", p, t);
    return {
      id: "Moon", title: "The Moon", kind: name, time: t, target: "Moon",
      fov: 14, where: where({ alt, az }), text, point: true,
      eyepiece: "Moon", constellations: [constellationAt(dir)],
      facts: [
        ["Lit", `${lit}%`],
        ["Distance", distance(km, f)],
        ...(rs.set ? [["Sets", clock(rs.set)] as [string, string]] : []),
      ],
    };
  };

  // --- Planets -----------------------------------------------------------------
  const planetStop = (id: BodyId, t: Date): Stop => {
    const { alt, az } = bodyAltAz(id, p, t);
    const { dir, dist } = bodyVector(id, p, t);
    const con = CONSTELLATION_FIGURES[constellationAt(dir)];
    const mag = magnitudeOf(id, t);
    const left = at(t, -dist * 8.3168 * 60_000);
    const text = [PLANET_NOTES[id]];
    const extra = planetTonight(id, t, dist, gear);
    if (extra) text.push(extra);
    text.push(
      `The light reaching you left ${id} ${lightTime(dist)} ago, at ${clock(left)}.`,
    );
    const rs = riseSet(id, p, t);
    return {
      id, title: id, kind: `Planet in ${con?.name ?? "the sky"}`, time: t,
      target: id, fov: NAKED.includes(id) ? 50 : 24, where: where({ alt, az }),
      text, point: true, eyepiece: id, constellations: con ? [con.id] : [],
      facts: [
        ["Magnitude", signed(mag)],
        ["Distance", distance(auToKm(dist), f)],
        ...(rs.set ? [["Sets", clock(rs.set)] as [string, string]] : []),
      ],
    };
  };

  const early: Stop[] = [];
  for (const id of candidates) {
    if (seen(id, start) && bodyAltAz(id, p, start).alt > 8) {
      evening.push(planetStop(id, start));
      continue;
    }
    // Gone before full dark: catch it in twilight, if that is still to come.
    const t = night.civil;
    if (!dark && !o.startAt && t && NAKED.includes(id) && o.now < at(t, 0.3 * HOUR) && seen(id, t)) {
      early.push(planetStop(id, t));
      continue;
    }
    const best = firstGood(at(start, HOUR / 2), dawn, (x) =>
      bodyAltAz(id, p, x).alt > 18 && seen(id, x),
    ) ?? firstGood(at(start, HOUR / 2), at(dawn, HOUR / 2), (x) =>
      bodyAltAz(id, p, x).alt > 9 && seen(id, x),
    );
    if (best) later.push(planetStop(id, best));
  }
  const moonNow = bodyAltAz("Moon", p, start).alt > 5 && moonLit(start) > 0.01;
  if (moonNow) evening.push(moonStop(start));
  else {
    const t = night.civil;
    if (!dark && !o.startAt && t && o.now < t && bodyAltAz("Moon", p, t).alt > 4 && moonLit(t) > 0.01)
      early.push(moonStop(t));
    else {
      const best = firstGood(at(start, HOUR / 2), dawn, (x) =>
        bodyAltAz("Moon", p, x).alt > 14 && moonLit(x) > 0.01);
      if (best) later.push(moonStop(best));
    }
  }

  // --- Tonight only ---------------------------------------------------------------
  const special: Stop[] = [];
  const eclipse = lunarEclipse(night, p);
  if (eclipse && eclipse.end > o.now) {
    const t = eclipse.peak > start ? eclipse.peak : start;
    const a = bodyAltAz("Moon", p, t);
    special.push({
      id: "eclipse", title: `${capital(eclipse.kind)} lunar eclipse`,
      kind: "Tonight only", time: t, target: "Moon", fov: 34,
      where: where(a), point: true, eyepiece: "Moon",
      text: [
        eclipse.total
          ? `The Moon slides right into the Earth's shadow and turns the colour of copper. That red is the light of every sunrise and sunset on Earth, bent round the edge of our air.`
          : eclipse.kind === "partial"
            ? "The Earth's shadow takes a bite out of the Moon. Its curved edge was one of the first proofs that the Earth is round."
            : "The Moon grazes the Earth's outer shadow. It is subtle: look for a grey smudge along one side.",
        `It begins at ${clock(eclipse.begin)}, is deepest at ${clock(eclipse.peak)} and ends at ${clock(eclipse.end)}. It is perfectly safe to watch.`,
      ],
      facts: [["Begins", clock(eclipse.begin)], ["Deepest", clock(eclipse.peak)], ["Ends", clock(eclipse.end)]],
    });
  }

  const shower = activeShower(night.darkest);
  if (shower && !bright) {
    const { shower: s, days } = shower;
    const v = radec(s.ra, s.dec);
    let best = start, bestAlt = -90;
    for (let t = +start; t < +dawn; t += HOUR / 2) {
      const { alt } = altAzOf(v, p, new Date(t));
      if (alt > bestAlt) (bestAlt = alt), (best = new Date(t));
    }
    const rate = meteorRate(s, days, bestAlt, limitAt(best));
    if (bestAlt > 10 && rate >= 1) {
      const peak = Math.abs(days) < 0.6
        ? "Tonight is the peak."
        : days > 0
          ? `The peak is ${days < 1.5 ? "tomorrow night" : `about ${words(Math.round(days))} days away`}.`
          : `The peak was ${days > -1.5 ? "last night" : `about ${words(Math.round(-days))} days ago`}, and stragglers are still falling.`;
      special.push({
        id: "shower", title: `The ${s.name}`, kind: "Meteor shower",
        time: best, target: v, fov: 85, point: false, radiant: v,
        where: `Meteors can appear anywhere, but they all trace back towards the ${compass(altAzOf(v, p, best).az)}.`,
        text: [
          `${peak} ${s.text}`,
          `At its best, around ${clock(best)}, expect ${rate < 5 ? "only a few" : `up to ${Math.round(rate / 5) * 5}`} an hour. Lie back, take in as much sky as you can, and give your eyes twenty minutes without a screen.`,
        ],
        facts: [["Best", clock(best)], ["Expect", rate < 5 ? "A few an hour" : `Up to ${Math.round(rate / 5) * 5} an hour`]],
      });
    }
  }

  const close = pairs(p, start, 5.5).find(({ dirA, dirB }) =>
    [dirA, dirB].every((v) => altAzOf(v, p, start).alt > 6));
  if (close) {
    const mid = norm(close.dirA.map((x, i) => x + close.dirB[i]) as Vec);
    const fingers = close.degrees < 1.2
      ? "less than a finger's width at arm's length"
      : close.degrees < 3
        ? "about two fingers at arm's length"
        : "about three fingers at arm's length";
    special.push({
      id: "pair", title: `${capital(the(close.a))} meets ${the(close.b as BodyId)}`,
      kind: "Tonight only", time: start, target: mid, fov: 28, point: false,
      where: where(altAzOf(mid, p, start)),
      text: [
        `They are ${close.degrees.toFixed(1)} degrees apart tonight, ${fingers}. They only look close. One is far beyond the other, and in a few days they will have drifted apart.`,
      ],
      facts: [["Apart", `${close.degrees.toFixed(1)}°`]],
    });
  }

  // --- Stars, figures and deep sky ---------------------------------------------
  const wanted = o.length === "short" ? 6 : 12;
  const fixed = fixedStops({ p, t: start, limit, gear, bright, format: f });
  const always = early.length + evening.length + special.length;
  const room = Math.max(
    o.length === "short" ? 2 : 5,
    wanted - always - Math.min(later.length, 2) - 2,
  );
  evening.push(...pick(fixed, room));

  // Things about to set come first, so the tour runs from west to east.
  const dirOf = (s: Stop) =>
    typeof s.target === "string" ? bodyVector(s.target, p, s.time).dir : s.target;
  const setting = (s: Stop) => {
    const { alt, az } = altAzOf(dirOf(s), p, start);
    const west = ((az - 180 + 540) % 360) - 180; // + west of south, - east
    return Math.sin((west * Math.PI) / 180) * Math.cos((alt * Math.PI) / 180);
  };
  evening.sort((a, b) => setting(b) - setting(a));
  // From there, always turn to the nearest thing not yet visited.
  for (let i = 0; i < evening.length - 2; i++) {
    const away = (s: Stop) => separation(dirOf(evening[i]), dirOf(s));
    const near = evening.slice(i + 1).sort((a, b) => away(a) - away(b));
    evening.splice(i + 1, near.length, ...near);
  }

  const extras = [...special, ...later]
    .sort((a, b) => +a.time - +b.time)
    .slice(0, o.length === "short" ? 2 : 5);
  const now = extras.filter((s) => +s.time - +start < HOUR / 4);
  const rest = extras.filter((s) => +s.time - +start >= HOUR / 4);

  const middle = [...early, ...now, ...evening, ...rest];
  let jumps = 0;
  for (const s of middle) {
    if (+s.time - +start >= HOUR / 4 && s.id !== "eclipse" && s.id !== "shower") {
      const t = clock(s.time);
      s.text.unshift(
        [
          `This one is worth waiting for, so we have moved the sky on to ${t}.`,
          `Now it is ${t}, and something new has risen.`,
          `On again, to ${t}.`,
        ][Math.min(jumps++, 2)],
      );
    }
    else if (+s.time < +start)
      s.text.unshift(`Go out early for this one. At ${clock(s.time)} the sky is still blue, and it will be gone by nightfall.`);
  }

  const summary = bright
    ? brightSummary(evening)
    : summarise(evening, [...early, ...later], p, start, clock);
  const stops = [
    opening({ night, start, live, bright, cloud, place: p, format: f, site, summary, early: early[0], facing: o.facing }),
    ...middle,
    closing(night, middle.length ? middle[middle.length - 1].time : start, p, f),
  ];
  return { night, start, window: [first, dawn], bright, summary, stops, cloud };
}

// --- Pieces ------------------------------------------------------------------

function firstGood(from: Date, to: Date, ok: (t: Date) => boolean): Date | null {
  for (let t = +from; t <= +to; t += HOUR / 6)
    if (ok(new Date(t))) return new Date(t);
  return null;
}

interface FixedContext {
  p: Place;
  t: Date;
  limit: number;
  gear: Gear;
  bright: boolean;
  format: Format;
}
interface Scored {
  score: number;
  group: "figure" | "deep";
  /** Region of sky, so the tour spreads out. */
  key: string;
  stop: Stop;
}

function fixedStops({ p, t, limit, gear, bright, format }: FixedContext): Scored[] {
  const out: Scored[] = [];
  const sky = bright ? SITE_LIMIT.suburb : limit;
  const altOf = (v: Vec) => altAzOf(v, p, t);
  const lift = (alt: number) => clamp((alt - 10) / 28, 0, 1) * (alt > 80 ? 0.9 : 1);
  const moon = bodyVector("Moon", p, t).dir;
  const glare = bodyAltAz("Moon", p, t).alt > 0 ? moonLit(t) : 0;
  const near = (v: Vec) => (glare > 0.5 && separation(v, moon) < 15 ? 0.6 : 1);
  const tip = (n: { binoculars?: string; telescope?: string }) =>
    (gear === "telescope" && (n.telescope ?? n.binoculars)) ||
    (gear === "binoculars" && n.binoculars) || "";
  const starFacts = (name?: string): [string, string][] => {
    const s = name ? starByName(name) : undefined;
    return s ? [["Brightest star", s.name], ["Magnitude", signed(s.mag)]] : [];
  };
  const upFor = (v: Vec): [string, string][] => {
    const rs = riseSet(v, p, t);
    return rs.set ? [["Sets", time(rs.set, format)]] : [["Sets", "Never, from here"]];
  };

  const replaced = new Set<string>();
  for (const [id, n] of Object.entries(ASTERISMS)) {
    const fig = ASTERISM_FIGURES[id];
    const lowest = Math.min(...fig.lines.flat().map((v) => altOf(v).alt));
    if (lowest < 6) continue;
    if (n.replaces) replaced.add(n.replaces);
    const a = altOf(fig.center);
    out.push({
      score: n.interest * lift(a.alt) * near(fig.center), group: "figure",
      key: n.replaces ?? id,
      stop: {
        id, title: n.title, kind: "Star pattern", time: t, target: fig.center,
        fov: clamp(fig.radius * 2.6, 40, 105), where: where(a), asterism: id,
        text: [n.text, tip(n)].filter(Boolean), point: false,
        facts: [...upFor(fig.center)],
      },
    });
  }
  for (const [id, n] of Object.entries(CONSTELLATIONS)) {
    if (replaced.has(id)) continue;
    const fig = CONSTELLATION_FIGURES[id];
    const a = altOf(fig.center);
    const star = n.star ? starByName(n.star) : undefined;
    const low = Math.min(a.alt, star ? altOf(star.v).alt : 90);
    if (low < 8) continue;
    // Faint figures need a dark sky to be worth the search.
    const faint = star && star.mag < 2 ? 1 : clamp((sky - 2.6) / 2, 0.15, 1);
    out.push({
      score: n.interest * lift(low) * near(fig.center) * faint,
      group: "figure", key: id,
      stop: {
        id, title: fig.name,
        kind: fig.english && fig.english !== fig.name
          ? `Constellation, the ${fig.english}`.replace("the The ", "the ")
          : "Constellation",
        time: t, target: fig.center, fov: clamp(fig.radius * 3.4, 38, 90),
        where: where(a), text: [n.text, tip(n)].filter(Boolean),
        constellations: [id], point: false,
        facts: [...starFacts(n.star), ...upFor(fig.center)],
      },
    });
  }
  for (const [id, n] of Object.entries(DEEP_SKY)) {
    const d = DEEP_SKY_OBJECTS.find((x) => x.id === id)!;
    const a = altOf(d.v);
    const spare = sky - extinction(a.alt) - n.needs[NEEDS[gear]];
    if (a.alt < 15 || spare < 0) continue;
    const con = constellationAt(d.v);
    out.push({
      score: n.interest * lift(a.alt) * near(d.v) * clamp(0.75 + spare / 4, 0, 1.05),
      group: "deep", key: con,
      stop: {
        id, title: d.name || d.id,
        kind: `${DEEP_TYPES[d.type]} in ${CONSTELLATION_FIGURES[con]?.name ?? ""}`,
        time: t, target: d.v, fov: n.fov ?? 20, where: where(a),
        text: [n.text, tip(n)].filter(Boolean), constellations: [con],
        point: true,
        facts: [
          ...(d.name && d.name !== d.id ? [["Catalogue", d.id] as [string, string]] : []),
          ["Magnitude", signed(d.mag)], ...upFor(d.v),
        ],
      },
    });
  }
  if (gear === "telescope") {
    const v = radec(ALBIREO.ra, ALBIREO.dec);
    const a = altOf(v);
    if (a.alt > 15)
      out.push({
        score: ALBIREO.interest * lift(a.alt), group: "deep", key: "Cyg",
        stop: {
          id: "Albireo", title: "Albireo", kind: "Double star in Cygnus",
          time: t, target: v, fov: 16, where: where(a), text: [ALBIREO.text],
          constellations: ["Cyg"], point: true, facts: upFor(v),
        },
      });
  }
  return out;
}

/** The best stops, spread over the sky and with deep sky kept in balance. */
function pick(all: Scored[], room: number): Stop[] {
  const chosen: Scored[] = [];
  const pool = all.filter((s) => s.score > 0.8);
  while (chosen.length < room && pool.length) {
    const deep = chosen.filter((c) => c.group === "deep").length;
    let best = -1, top = 0;
    pool.forEach((s, i) => {
      let v = s.score;
      if (s.group === "deep" && deep >= Math.ceil(room * 0.4)) v *= 0.3;
      for (const c of chosen) {
        const d = separation(s.stop.target as Vec, c.stop.target as Vec);
        if (c.key === s.key) v *= 0.75;
        else if (d < 25) v *= 0.8;
      }
      if (v > top) (top = v), (best = i);
    });
    if (best < 0) break;
    chosen.push(...pool.splice(best, 1));
  }
  return chosen.map((c) => c.stop);
}

interface OpeningContext {
  night: Night;
  start: Date;
  live: boolean;
  bright: boolean;
  cloud: number | null;
  place: Place;
  format: Format;
  site: SkyQuality;
  summary: string;
  early?: Stop;
  facing?: number;
}
function opening(c: OpeningContext): Stop {
  const { night, start, format: f, place: p } = c;
  const clock = (d: Date) => time(d, f);
  const sunset = night.sunset;
  const text: string[] = [];
  if (c.bright)
    text.push(
      night.darkestSun > -0.8
        ? `The Sun does not set in ${p.name} tonight, so no stars will come out. We have dimmed the daylight to show what is up there behind it.`
        : `In ${p.name} the sky never gets properly dark tonight. We have dimmed the glow to show what is up there behind it.`,
    );
  else if (c.live)
    text.push(`This is the sky over ${p.name} right now.`);
  else
    text.push(
      `${sunset ? `The Sun sets at ${clock(sunset)}. ` : ""}By ${clock(start)} it will be dark enough for the tour, and this is how the sky over ${p.name} will look then.`,
    );
  if (c.summary) text.push(c.summary);
  if (c.cloud !== null)
    text.push(
      c.cloud > 75
        ? "The forecast is cloudy, so this may be a night to enjoy from the sofa."
        : c.cloud > 35
          ? "The forecast has some cloud, so take your chances in the gaps."
          : "The forecast is clear. Give your eyes twenty minutes to adjust to the dark.",
    );
  text.push(
    "To measure the sky, hold a fist out at arm's length. It covers about ten degrees, and nine of them stack from horizon to overhead.",
  );
  const az = c.facing ?? showiest(p, start);
  return {
    id: "opening", title: c.live ? "The sky right now" : "Tonight's sky",
    kind: date(start, f, "long"), time: start,
    target: applyInverse(horizonMatrix(p, start), fromAltAz({ alt: 28, az })),
    fov: 120, where: `Face ${compass(az)} to begin.`, text, point: false,
    facts: [
      ...(sunset ? [["Sunset", clock(sunset)] as [string, string]] : []),
      ...(night.astronomical ? [["Fully dark", clock(night.astronomical)] as [string, string]] : []),
      ...(night.sunrise ? [["Sunrise", clock(night.sunrise)] as [string, string]] : []),
    ],
  };
}

/** Which way to face first: towards the most bright things. */
export function showiest(p: Place, t: Date): number {
  const things = STARS.filter((s) => s.mag < 2.6).map((s) => ({ v: s.v, w: 3 - s.mag }));
  for (const id of [...NAKED, "Moon"] as BodyId[])
    things.push({ v: bodyVector(id, p, t).dir, w: id === "Moon" ? 3 * moonLit(t) : 3 });
  const m = horizonMatrix(p, t);
  const up = things.map(({ v, w }) => ({ h: apply(m, v), w })).filter(({ h }) => h[2] > 0.08);
  let best = p.latitude < 0 ? 0 : 180, top = 0;
  for (let az = 0; az < 360; az += 45) {
    const c = fromAltAz({ alt: 32, az });
    let sum = 0;
    for (const { h, w } of up) sum += w * smoothstep(0.55, 0.9, dot(h, c));
    // All else equal, face the side where the planets travel.
    if (az === (p.latitude < 0 ? 0 : 180)) sum *= 1.1;
    if (sum > top) (top = sum), (best = az);
  }
  return best;
}
const smoothstep = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

function closing(night: Night, t: Date, p: Place, f: Format): Stop {
  const coming = upcoming(night, p);
  return {
    id: "closing", title: "What comes next", kind: "End of the tour", time: t,
    target: applyInverse(horizonMatrix(p, t), fromAltAz({ alt: 89, az: p.latitude < 0 ? 0 : 180 })),
    fov: 150, where: "Now look straight up and take it all in.", point: false,
    text: coming.length
      ? ["That is tonight's sky. Here is what to look forward to."]
      : ["That is tonight's sky. Come back tomorrow: everything will have moved on a little."],
    facts: [], coming: coming.map((c) => ({ ...c, text: `${date(c.date, f)}: ${c.text}` })),
  };
}

function brightSummary(evening: Stop[]): string {
  const up = evening
    .filter((s) => PLANETS.includes(s.id as BodyId) || s.id === "Moon")
    .map((s) => the(s.id as BodyId));
  return up.length
    ? `${capital(list(up))} ${up.length > 1 ? "are" : "is"} up there too.`
    : "";
}

function summarise(
  evening: Stop[], others: Stop[], p: Place, t: Date, clock: (d: Date) => string,
): string {
  const planets = evening
    .filter((s) => PLANETS.includes(s.id as BodyId))
    .map((s) => s.id);
  const out: string[] = [];
  if (planets.length)
    out.push(`${list(planets)} ${planets.length > 1 ? "are" : "is"} up.`);
  else {
    const next = others.find((s) => PLANETS.includes(s.id as BodyId));
    if (next) out.push(`${next.id} is the planet to catch, at ${clock(next.time)}.`);
  }
  const lit = moonLit(t);
  const up = bodyAltAz("Moon", p, t).alt > 0;
  const phase = phaseName(moonAge(t));
  const lower = phase.includes("Moon") ? phase.toLowerCase().replace("moon", "Moon") : `${phase.toLowerCase()} Moon`;
  if (lit < 0.03) out.push("There is no Moon to spoil the view.");
  else if (up)
    out.push(`${capital(article(lower))} is in the ${compass(bodyAltAz("Moon", p, t).az)}${lit > 0.6 ? ", bright enough to wash out faint stars" : ""}.`);
  else {
    const rise = riseSet("Moon", p, t, 1).rise;
    out.push(
      rise && +rise - +t < 0.6 * DAY
        ? `${capital(article(lower))} rises at ${clock(rise)}, so faint things are best before then.`
        : "The Moon is down, which leaves the sky dark.",
    );
  }
  return out.join(" ");
}
const article = (s: string) => (s.startsWith("full") || s.startsWith("new") ? `the ${s}` : `a ${s}`);

/** Terminator feature for a phase angle, or null near full and new. */
export function terminatorFeature(age: number): string | null {
  if (age < 20 || age > 340 || (age > 165 && age < 195)) return null;
  const line = age < 180 ? 90 - age : 270 - age;
  const best = MOON_FEATURES.map(([lon, name]) => ({
    // Best a few degrees on the sunlit side of the line.
    off: Math.abs(lon - (line + (age < 180 ? 5 : -5))), name,
  })).sort((a, b) => a.off - b.off)[0];
  return best.off < 9 ? best.name : null;
}

function fullMoonName(t: Date, p: Place): string {
  if (p.latitude < 0) return "";
  const y = t.getUTCFullYear();
  const equinox = +A.Seasons(y).sep_equinox.date;
  const off = (+t - equinox) / DAY;
  const month = t.getUTCMonth();
  const name =
    Math.abs(off) < 14.8 ? "Harvest"
    : off >= 14.8 && off < 44.5 ? "Hunter's"
    : ["Wolf", "Snow", "Worm", "Pink", "Flower", "Strawberry", "Buck", "Sturgeon", "Corn", "Hunter's", "Beaver", "Cold"][month];
  return `In North American tradition this is the ${name} Moon.`;
}

function planetTonight(id: BodyId, t: Date, dist: number, gear: Gear): string {
  const scope = gear === "telescope";
  if (id === "Jupiter") {
    const moons = jupiterMoons(t).filter((m) => !m.hidden);
    const east = moons.filter((m) => m.x > 0).map((m) => m.name);
    const west = moons.filter((m) => m.x < 0).map((m) => m.name);
    const parts = [
      east.length ? `${list(east)} to the east` : "",
      west.length ? `${list(west)} to the west` : "",
    ].filter(Boolean);
    return `${gear === "eyes" ? "Even steady binoculars show" : "Look for"} its four big moons, strung out in a line. Tonight ${parts.join(", and ")}${moons.length < 4 ? `, with the rest hidden by the planet` : ""}. Galileo saw them move night by night, and it changed what people thought the universe was.`;
  }
  if (id === "Saturn") {
    const tilt = Math.abs(A.Illumination(A.Body.Saturn, t).ring_tilt ?? 0);
    const how = tilt < 4
      ? "nearly edge-on, a thin bright line through the planet"
      : tilt < 14 ? "tipped only slightly towards us, so they look narrow"
      : "opened wide towards us, so the dark gap in them may show too";
    return `${scope ? "In your telescope" : "In a small telescope"} the rings are ${how}. The tilt is ${Math.round(tilt)} degrees.`;
  }
  if (id === "Venus" || id === "Mercury") {
    const lit = Math.round(A.Illumination(A.Body[id], t).phase_fraction * 100);
    return `A telescope shows a tiny ${lit < 45 ? "crescent" : lit < 55 ? "half" : "lopsided disc"}, ${lit}% lit. Like the Moon, it has phases.`;
  }
  if (id === "Mars") {
    const next = A.SearchRelativeLongitude(A.Body.Mars, 0, new Date(+t - 40 * DAY)).date;
    const days = Math.round((+next - +t) / DAY);
    if (Math.abs(days) <= 40)
      return `This is the time to look. Mars and Earth are close together, which happens only every 26 months, and it is ${angularRadius("Mars", dist) * 7200 > 18 ? "unusually large" : "at its brightest"}.`;
    return days < 330
      ? "It is getting closer and brighter every week as the Earth catches up with it."
      : "Earth is pulling away from it now, so it is slowly fading.";
  }
  if (id === "Uranus" || id === "Neptune")
    return scope
      ? "At 150 times magnification it swells from a point into a tiny coloured disc."
      : "Use the arrow and the star pattern around it: in binoculars it looks like just another star.";
  return "";
}
