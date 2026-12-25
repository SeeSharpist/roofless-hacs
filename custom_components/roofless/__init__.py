"""Roofless: tonight's sky, with a guided tour, inside Home Assistant.

All the astronomy happens in the browser. This side serves the files, adds the
sidebar panel and the dashboard card, and tells the frontend how it is set up.
"""

from __future__ import annotations

from pathlib import Path

from homeassistant.components import frontend
from homeassistant.components.http import StaticPathConfig
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers.typing import ConfigType
from homeassistant.loader import async_get_integration

from .const import (
    CONF_SIDEBAR,
    DOMAIN,
    ENTRY_FILE,
    NAME,
    PANEL_PATH,
    STATIC_URL,
)
from .websocket import async_register_commands

CONFIG_SCHEMA = cv.config_entry_only_config_schema(DOMAIN)
FRONTEND_DIR = Path(__file__).parent / "frontend"


async def async_setup(hass: HomeAssistant, config: ConfigType) -> bool:
    """Serve the frontend files. Paths cannot be removed, so this runs once."""
    await hass.http.async_register_static_paths(
        [StaticPathConfig(STATIC_URL, str(FRONTEND_DIR), cache_headers=True)]
    )
    async_register_commands(hass)
    return True


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Add the dashboard card and the sidebar panel."""
    integration = await async_get_integration(hass, DOMAIN)
    # The files are cached hard, so their address changes whenever they do.
    built = await hass.async_add_executor_job(
        lambda: int((FRONTEND_DIR / ENTRY_FILE).stat().st_mtime)
    )
    url = f"{STATIC_URL}/{ENTRY_FILE}?v={integration.version}-{built}"

    frontend.add_extra_js_url(hass, url)
    entry.async_on_unload(lambda: frontend.remove_extra_js_url(hass, url))

    if entry.options.get(CONF_SIDEBAR, True):
        frontend.async_register_built_in_panel(
            hass,
            component_name="custom",
            sidebar_title=NAME,
            sidebar_icon="mdi:telescope",
            frontend_url_path=PANEL_PATH,
            config={
                "_panel_custom": {
                    "name": "roofless-panel",
                    "module_url": url,
                    "embed_iframe": False,
                    "trust_external": False,
                    "handle_safe_area": True,
                }
            },
            require_admin=False,
        )
        entry.async_on_unload(lambda: frontend.async_remove_panel(hass, PANEL_PATH))

    entry.async_on_unload(entry.add_update_listener(_async_reload))
    return True


async def async_unload_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Take everything back out; the unload callbacks do the work."""
    return True


async def _async_reload(hass: HomeAssistant, entry: ConfigEntry) -> None:
    """Apply changed options."""
    await hass.config_entries.async_reload(entry.entry_id)
