import type { Facing } from "./facing.ts";

// The slice of Home Assistant's frontend API this project uses.
export interface HassEntity {
  entity_id: string;
  state: string;
  attributes: Record<string, any>;
}
export interface Hass {
  config: {
    latitude: number;
    longitude: number;
    elevation: number;
    time_zone: string;
    location_name: string;
    unit_system: { length: string };
  };
  locale?: { language: string; time_format: string; time_zone?: string };
  language?: string;
  states: Record<string, HassEntity>;
  dockedSidebar?: string;
  callWS<T>(msg: Record<string, unknown>): Promise<T>;
  callApi<T>(method: string, path: string, data?: unknown): Promise<T>;
  connection: {
    subscribeMessage<T>(
      cb: (m: T) => void, msg: Record<string, unknown>,
    ): Promise<() => void>;
  };
}
/** Set in the integration's options. */
export interface PlanetariumConfig {
  site: "city" | "suburb" | "rural";
  facing: Facing;
  weather_entity?: string | null;
  tts_entity?: string | null;
  panel: boolean;
}
