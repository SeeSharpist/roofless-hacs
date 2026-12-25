// Which way this device points, from its own compass and motion sensors.
import { DEG, angleDiff, clamp, mod, type AltAz } from "../astro/sky.ts";

/**
 * Turns the browser's orientation angles into the direction the back of the
 * device faces. `screen` is how far the picture is turned on the device.
 */
export function pointing(alpha: number, beta: number, gamma: number, screen = 0): AltAz {
  const [a, b, g, s] = [alpha * DEG, beta * DEG, gamma * DEG, screen * DEG];
  const cz = Math.cos(a), sz = Math.sin(a), cx = Math.cos(b), sx = Math.sin(b), cy = Math.cos(g), sy = Math.sin(g);
  // The device's right, top and back as seen from the ground: east, north, up.
  const right = [cz * cy - sz * sx * sy, cy * sz + cz * sx * sy];
  const top = [-cx * sz, cz * cx];
  const back = [-(cy * sz * sx + cz * sy), -(sz * sy - cz * cy * sx), -cx * cy];
  const up = [0, 1].map((i) => right[i] * Math.sin(s) + top[i] * Math.cos(s));
  // Lying flat or held overhead, the back says nothing about north, but the
  // top of the picture does. This weighing of both holds in every position.
  const h = clamp(back[2], -1, 1), level = Math.sqrt(1 - h * h);
  const [east, north] = [0, 1].map((i) => level * back[i] - h * up[i]);
  return { alt: Math.asin(h) / DEG, az: mod(Math.atan2(east, north) / DEG, 360) };
}

/** How far a compass needle points east of true north here, in degrees. */
export async function declination(latitude: number, longitude: number, now = new Date()): Promise<number> {
  const { default: magnetism } = await import("geomagnetism");
  // The model ends in November 2029. After that its last day is the best guess.
  const day = new Date(Math.min(+now, Date.UTC(2029, 10, 1)));
  return magnetism.model(day).point([latitude, longitude]).decl;
}

/**
 * off: not asked for. waiting: no reading yet. ask: needs a tap to allow it.
 * none: no compass here. insecure: browsers want https for this.
 */
export type CompassState = "off" | "waiting" | "on" | "ask" | "denied" | "none" | "insecure";

type IosEvent = DeviceOrientationEvent & { webkitCompassHeading?: number; webkitCompassAccuracy?: number };
type IosClass = { requestPermission?: () => Promise<string> };

export class Compass {
  state: CompassState = "off";
  /** The latest direction, from true north. */
  at: AltAz | null = null;
  private turn = 0;
  private ios: number | null = null;
  private timer = 0;
  private run = 0;

  constructor(private changed: (s: CompassState) => void) {}

  /** `tapped` when called from a tap, which some devices need to ask for permission. */
  async start(here: { latitude: number; longitude: number }, tapped = false) {
    if (this.state === "on" || this.state === "waiting") return;
    const run = ++this.run;
    if (!window.isSecureContext) return this.set("insecure");
    if (!("DeviceOrientationEvent" in window)) return this.set("none");
    // Readings are the proof: some browsers say no here and send them anyway.
    window.addEventListener("deviceorientationabsolute", this.read);
    window.addEventListener("deviceorientation", this.read);
    declination(here.latitude, here.longitude).then((d) => (this.turn = d), () => undefined);
    const ask = (DeviceOrientationEvent as unknown as IosClass).requestPermission;
    let silence: CompassState = "none";
    if (ask) {
      const answer = await ask.call(DeviceOrientationEvent).catch(() => (tapped ? "denied" : "ask"));
      if (run !== this.run || this.at) return;
      if (answer === "ask") return this.set("ask");
      if (answer !== "granted") silence = "denied";
    }
    this.set("waiting");
    // Without a compass there is no error, only silence.
    clearTimeout(this.timer);
    this.timer = window.setTimeout(() => this.state === "waiting" && this.set(silence), 2500);
  }
  stop() {
    this.run++;
    clearTimeout(this.timer);
    window.removeEventListener("deviceorientationabsolute", this.read);
    window.removeEventListener("deviceorientation", this.read);
    this.at = this.ios = null;
    if (this.state !== "off") this.set("off");
  }

  private read = (event: Event) => {
    const e = event as IosEvent;
    if (e.alpha == null || e.beta == null || e.gamma == null) return;
    const p = pointing(e.alpha, e.beta, e.gamma, screen.orientation?.angle ?? 0);
    if (e.webkitCompassHeading != null) {
      // Here the angles start from an arbitrary direction, and the compass is
      // given apart. It turns around when held overhead, so only trust it lower.
      const known = e.webkitCompassHeading >= 0 && (e.webkitCompassAccuracy ?? 0) >= 0;
      if (known && (this.ios === null || p.alt < 40)) {
        const off = angleDiff(e.webkitCompassHeading, p.az);
        this.ios = this.ios === null ? off : this.ios + angleDiff(off, this.ios) * 0.1;
      }
      if (this.ios === null) return;
      p.az += this.ios;
    } else if (!e.absolute && e.type !== "deviceorientationabsolute") return;
    this.at = { alt: p.alt, az: mod(p.az + this.turn, 360) };
    if (this.state !== "on") {
      clearTimeout(this.timer);
      this.set("on");
    }
  };
  private set(s: CompassState) {
    this.state = s;
    this.changed(s);
  }
}
