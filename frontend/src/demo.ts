// A page without Home Assistant, for trying the planetarium out.
import "./ui/app.ts";
import type { PlanetariumApp } from "./ui/app.ts";
import { zoneOffset } from "./astro/sky.ts";
import { largestIn } from "./ui/places.ts";

// Guess a place from the browser's time zone. It never leaves the page.
const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
const now = new Date();
largestIn((z) => z === zone, (z) => zoneOffset(now, z) === zoneOffset(now, zone)).then((place) => {
  const app = document.createElement("roofless-app") as PlanetariumApp;
  app.start = place;
  document.getElementById("app")!.append(app);
});
