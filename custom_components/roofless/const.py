"""Constants for Roofless."""

from typing import Final

DOMAIN: Final = "roofless"
NAME: Final = "Roofless"

PANEL_PATH: Final = "roofless"
STATIC_URL: Final = "/roofless_static"
ENTRY_FILE: Final = "roofless.js"

CONF_SKY: Final = "sky"
CONF_WEATHER: Final = "weather_entity"
CONF_TTS: Final = "tts_entity"
CONF_SIDEBAR: Final = "show_in_sidebar"

SKIES: Final = ["city", "suburb", "rural"]
DEFAULT_SKY: Final = "suburb"

EVENT_TOUR: Final = "roofless_tour"
TOUR_ACTIONS: Final = ["started", "stop", "stopped", "finished"]
