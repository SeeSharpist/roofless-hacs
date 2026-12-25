import assert from "node:assert/strict";
import { test } from "node:test";
import { angleDiff } from "../src/astro/sky.ts";
import { declination, pointing } from "../src/sky/compass.ts";

const is = (got: { alt: number; az: number }, az: number, alt: number, what: string) => {
  assert.ok(Math.abs(angleDiff(got.az, az)) < 0.01, `${what}: az ${got.az} for ${az}`);
  assert.ok(Math.abs(got.alt - alt) < 0.01, `${what}: alt ${got.alt} for ${alt}`);
};

test("a device points where its back faces, however it is held", () => {
  // Alpha counts the other way round from a compass.
  for (const az of [0, 45, 90, 200, 315]) {
    const alpha = (360 - az) % 360;
    is(pointing(alpha, 0, 0), az, -90, "flat on a table, by its top edge");
    is(pointing(alpha, 45, 0), az, -45, "held to be read");
    is(pointing(alpha, 90, 0), az, 0, "upright");
    is(pointing(alpha, 130, 0), az, 40, "raised to the sky");
    is(pointing(alpha, 180, 0), az, 90, "overhead");
  }
});

test("turning the picture sideways does not turn the sky", () => {
  // Upright, then turned a quarter left: the back faces 90 degrees from alpha.
  is(pointing(0, 0, -90, 90), 90, 0, "landscape, top edge to the left");
  is(pointing(0, 0, 90, 270), 270, 0, "landscape, top edge to the right");
  is(pointing(0, 0, -45, 90), 90, -45, "landscape, held to be read");
  is(pointing(0, 0, 45, 270), 270, -45, "the other landscape, held to be read");
});

test("compass north is corrected to true north", async () => {
  // From the test values published with the World Magnetic Model 2025.
  const near = async (lat: number, lon: number, decl: number) =>
    assert.ok(Math.abs((await declination(lat, lon, new Date("2029-07-02"))) - decl) < 0.1);
  await near(9, -172, 9.24);
  await near(17, 5, 0.89);
  await near(-18, 138, 4.45);
  assert.ok(Number.isFinite(await declination(43.6, -84.2, new Date("2035-01-01"))));
});
