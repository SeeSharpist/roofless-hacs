"""The integration, from setup to removal."""

from __future__ import annotations

import json
from pathlib import Path
import re

from pytest_homeassistant_custom_component.common import (
    MockConfigEntry,
    async_capture_events,
)

from custom_components.roofless.const import DOMAIN, EVENT_TOUR, PANEL_PATH
from homeassistant import config_entries
from homeassistant.components import frontend
from homeassistant.core import HomeAssistant
from homeassistant.data_entry_flow import FlowResultType
from homeassistant.setup import async_setup_component

ROOT = Path(__file__).parent.parent / "custom_components" / DOMAIN
OPTIONS = {"sky": "rural", "show_in_sidebar": True}


async def _setup(hass: HomeAssistant, options: dict | None = None) -> MockConfigEntry:
    # The real frontend and http, but no need for the built web app itself.
    assert await async_setup_component(hass, "http", {})
    assert await async_setup_component(hass, "websocket_api", {})
    entry = MockConfigEntry(domain=DOMAIN, options=options or OPTIONS)
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    return entry


def _scripts(hass: HomeAssistant) -> set[str]:
    return set(hass.data[frontend.DATA_EXTRA_MODULE_URL].urls)


async def test_config_flow_and_single_instance(hass: HomeAssistant) -> None:
    """One form, one entry, and no second one."""
    hass.states.async_set("weather.home", "sunny")
    flow = await hass.config_entries.flow.async_init(
        DOMAIN, context={"source": config_entries.SOURCE_USER}
    )
    assert flow["type"] is FlowResultType.FORM
    weather = next(k for k in flow["data_schema"].schema if k == "weather_entity")
    assert weather.description == {"suggested_value": "weather.home"}
    done = await hass.config_entries.flow.async_configure(
        flow["flow_id"], {"sky": "city", "show_in_sidebar": True}
    )
    assert done["type"] is FlowResultType.CREATE_ENTRY
    assert done["options"]["sky"] == "city"
    assert done["options"]["facing"] == "best"
    await hass.async_block_till_done()

    again = await hass.config_entries.flow.async_init(
        DOMAIN, context={"source": config_entries.SOURCE_USER}
    )
    assert again["type"] is FlowResultType.ABORT
    assert again["reason"] == "single_instance_allowed"


async def test_files_are_served(hass: HomeAssistant, hass_client_no_auth) -> None:
    """The panel, card script, and everything it points at can be fetched."""
    await _setup(hass)
    panel = hass.data[frontend.DATA_PANELS][PANEL_PATH]
    url = panel.config["_panel_custom"]["module_url"]
    assert url in _scripts(hass)
    client = await hass_client_no_auth()
    response = await client.get(url)
    assert response.status == 200
    assert "roofless-card" in await response.text()
    base = url.split("roofless.js")[0]
    for file in (ROOT / "frontend").iterdir():
        assert (await client.get(base + file.name)).status == 200


async def test_options_reload_and_unload(hass: HomeAssistant) -> None:
    """Hiding the panel keeps the card; unloading removes both."""
    entry = await _setup(hass)
    assert PANEL_PATH in hass.data[frontend.DATA_PANELS]

    flow = await hass.config_entries.options.async_init(entry.entry_id)
    await hass.config_entries.options.async_configure(
        flow["flow_id"],
        {"sky": "suburb", "facing": "compass", "show_in_sidebar": False},
    )
    await hass.async_block_till_done()
    assert PANEL_PATH not in hass.data[frontend.DATA_PANELS]
    assert entry.options["facing"] == "compass"
    assert any("roofless" in s for s in _scripts(hass))

    assert await hass.config_entries.async_unload(entry.entry_id)
    await hass.async_block_till_done()
    assert not any("roofless" in s for s in _scripts(hass))


async def test_websocket(
    hass: HomeAssistant, hass_ws_client, hass_read_only_access_token
) -> None:
    """Anyone in the house can load the options and take the tour."""
    entry = await _setup(hass, {**OPTIONS, "weather_entity": "weather.home"})
    events = async_capture_events(hass, EVENT_TOUR)
    ws = await hass_ws_client(hass, hass_read_only_access_token)

    await ws.send_json_auto_id({"type": f"{DOMAIN}/config"})
    assert (await ws.receive_json())["result"] == {
        "site": "rural",
        # Not in the stored options, as after an update from an older version.
        "facing": "best",
        "weather_entity": "weather.home",
        "tts_entity": None,
        "panel": True,
    }

    await ws.send_json_auto_id(
        {
            "type": f"{DOMAIN}/tour_event",
            "action": "stop",
            "stop": "Saturn",
            "index": 3,
            "total": 9,
        }
    )
    assert (await ws.receive_json())["success"]
    assert events[0].data == {
        "action": "stop",
        "stop": "Saturn",
        "index": 3,
        "total": 9,
    }

    await ws.send_json_auto_id({"type": f"{DOMAIN}/tour_event", "action": "explode"})
    assert not (await ws.receive_json())["success"]
    assert len(events) == 1

    await hass.config_entries.async_unload(entry.entry_id)
    await ws.send_json_auto_id({"type": f"{DOMAIN}/config"})
    assert (await ws.receive_json())["error"]["code"] == "not_found"


def test_built_files_match() -> None:
    """The committed build is whole, and translations match the source."""
    files = {f.name for f in (ROOT / "frontend").iterdir()}
    named = set()
    for file in (ROOT / "frontend").glob("*.js"):
        named |= set(re.findall(r"\./(chunk-\w+\.js)", file.read_text()))
    assert named
    assert named <= files
    strings = json.loads((ROOT / "strings.json").read_text())
    assert json.loads((ROOT / "translations" / "en.json").read_text()) == strings
