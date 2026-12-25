// Reads the tour aloud, with a Home Assistant voice when one is set and the
// browser's own otherwise.
import type { Hass } from "./types.ts";

export class Voice {
  private audio?: HTMLAudioElement;
  private turn = 0;
  constructor(private hass: () => Hass | undefined, private engine: () => string | null | undefined) {}

  get available() {
    return !!this.engine() || "speechSynthesis" in window;
  }

  /** Resolves true when it finished speaking, false if stopped or it failed. */
  async say(text: string): Promise<boolean> {
    this.stop();
    const turn = this.turn;
    const hass = this.hass(), engine = this.engine();
    if (hass && engine) {
      try {
        const { url, path } = await hass.callApi<{ url: string; path: string }>(
          "POST", "tts_get_url", { engine_id: engine, message: text },
        );
        if (turn !== this.turn) return false;
        const audio = (this.audio = new Audio(path || url));
        await audio.play();
        return await new Promise((done) => {
          audio.onended = () => done(true);
          audio.onerror = () => done(false);
          audio.onpause = () => done(audio.ended);
        });
      } catch (e) {
        if (turn !== this.turn) return false;
        console.warn("Roofless: text-to-speech failed, using the browser's voice", e);
      }
    }
    if (!("speechSynthesis" in window)) return false;
    return new Promise((done) => {
      const u = new SpeechSynthesisUtterance(text);
      u.lang = "en";
      u.rate = 0.94;
      // Some browsers offer speech but have no voices, and never say so.
      const mute = setTimeout(() => done(false), 4000);
      u.onstart = () => clearTimeout(mute);
      u.onend = () => (clearTimeout(mute), done(turn === this.turn));
      u.onerror = () => (clearTimeout(mute), done(false));
      speechSynthesis.speak(u);
    });
  }
  stop() {
    this.turn++;
    this.audio?.pause();
    this.audio = undefined;
    if ("speechSynthesis" in window) speechSynthesis.cancel();
  }
}
