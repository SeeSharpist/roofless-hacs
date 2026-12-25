/** Which way the sky opens: chosen in the integration, on a card or on a device. */
export type Facing = "best" | "north" | "east" | "south" | "west" | "compass";
export const FACINGS: [Facing, string][] = [
  ["best", "Best part of the sky"], ["compass", "Follow the compass"],
  ["north", "North"], ["east", "East"], ["south", "South"], ["west", "West"],
];
const AZIMUTH: Partial<Record<Facing, number>> = { north: 0, east: 90, south: 180, west: 270 };
/** Degrees from north, for the fixed directions only. */
export const azimuthOf = (f: Facing) => AZIMUTH[f];
