"""Constants for Roofless."""

from typing import Final

DOMAIN: Final = "roofless"
NAME: Final = "Roofless"

PANEL_PATH: Final = "roofless"
STATIC_URL: Final = "/roofless_static"
ENTRY_FILE: Final = "roofless.js"

CONF_SKY: Final = "sky"
CONF_FACING: Final = "facing"
CONF_WEATHER: Final = "weather_entity"
CONF_TTS: Final = "tts_entity"
CONF_SIDEBAR: Final = "show_in_sidebar"

SKIES: Final = ["city", "suburb", "rural"]
DEFAULT_SKY: Final = "suburb"
FACINGS: Final = ["best", "compass", "north", "east", "south", "west"]
DEFAULT_FACING: Final = "best"

EVENT_TOUR: Final = "roofless_tour"
TOUR_ACTIONS: Final = ["started", "stop", "stopped", "finished"]
