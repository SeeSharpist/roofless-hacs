"""What the frontend asks for, and what it reports back."""

from __future__ import annotations

from typing import Any

import voluptuous as vol

from homeassistant.components import websocket_api
from homeassistant.core import HomeAssistant, callback

from .const import (
    CONF_FACING,
    CONF_SIDEBAR,
    CONF_SKY,
    CONF_TTS,
    CONF_WEATHER,
    DEFAULT_FACING,
    DEFAULT_SKY,
    DOMAIN,
    EVENT_TOUR,
    TOUR_ACTIONS,
)


@callback
def async_register_commands(hass: HomeAssistant) -> None:
    """Register the websocket commands."""
    websocket_api.async_register_command(hass, websocket_config)
    websocket_api.async_register_command(hass, websocket_tour_event)


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/config"})
@callback
def websocket_config(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Send the integration's options."""
    entries = hass.config_entries.async_loaded_entries(DOMAIN)
    if not entries:
        connection.send_error(
            msg["id"], websocket_api.ERR_NOT_FOUND, "Roofless is not set up"
        )
        return
    options = entries[0].options
    connection.send_result(
        msg["id"],
        {
            "site": options.get(CONF_SKY, DEFAULT_SKY),
            "facing": options.get(CONF_FACING, DEFAULT_FACING),
            "weather_entity": options.get(CONF_WEATHER),
            "tts_entity": options.get(CONF_TTS),
            "panel": options.get(CONF_SIDEBAR, True),
        },
    )


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/tour_event",
        vol.Required("action"): vol.In(TOUR_ACTIONS),
        vol.Optional("stop"): vol.All(str, vol.Length(max=100)),
        vol.Optional("index"): vol.All(int, vol.Range(min=1, max=100)),
        vol.Optional("total"): vol.All(int, vol.Range(min=1, max=100)),
    }
)
@callback
def websocket_tour_event(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Fire an event as the tour moves on, so automations can follow it."""
    data = {k: msg[k] for k in ("action", "stop", "index", "total") if k in msg}
    hass.bus.async_fire(EVENT_TOUR, data, context=connection.context(msg))
    connection.send_result(msg["id"])
