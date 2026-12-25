"""Setting up Roofless from the interface."""

from __future__ import annotations

from typing import Any

import voluptuous as vol

from homeassistant.config_entries import (
    ConfigEntry,
    ConfigFlow,
    ConfigFlowResult,
    OptionsFlow,
)
from homeassistant.core import callback
from homeassistant.helpers.selector import (
    BooleanSelector,
    EntitySelector,
    EntitySelectorConfig,
    SelectSelector,
    SelectSelectorConfig,
    SelectSelectorMode,
)

from .const import (
    CONF_FACING,
    CONF_SIDEBAR,
    CONF_SKY,
    CONF_TTS,
    CONF_WEATHER,
    DEFAULT_FACING,
    DEFAULT_SKY,
    DOMAIN,
    FACINGS,
    NAME,
    SKIES,
)

SCHEMA = vol.Schema(
    {
        vol.Required(CONF_SKY, default=DEFAULT_SKY): SelectSelector(
            SelectSelectorConfig(
                options=SKIES,
                mode=SelectSelectorMode.LIST,
                translation_key=CONF_SKY,
            )
        ),
        vol.Required(CONF_FACING, default=DEFAULT_FACING): SelectSelector(
            SelectSelectorConfig(
                options=FACINGS,
                mode=SelectSelectorMode.LIST,
                translation_key=CONF_FACING,
            )
        ),
        vol.Optional(CONF_WEATHER): EntitySelector(
            EntitySelectorConfig(domain="weather")
        ),
        vol.Optional(CONF_TTS): EntitySelector(EntitySelectorConfig(domain="tts")),
        vol.Required(CONF_SIDEBAR, default=True): BooleanSelector(),
    }
)


class PlanetariumConfigFlow(ConfigFlow, domain=DOMAIN):
    """Set up the planetarium. There is only ever one."""

    VERSION = 1

    async def async_step_user(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        """Ask the few things worth asking."""
        if user_input is not None:
            return self.async_create_entry(title=NAME, data={}, options=user_input)

        suggested: dict[str, Any] = {}
        if weather := self.hass.states.async_entity_ids("weather"):
            suggested[CONF_WEATHER] = weather[0]
        return self.async_show_form(
            step_id="user",
            data_schema=self.add_suggested_values_to_schema(SCHEMA, suggested),
        )

    @staticmethod
    @callback
    def async_get_options_flow(config_entry: ConfigEntry) -> PlanetariumOptionsFlow:
        """Offer the same questions again later."""
        return PlanetariumOptionsFlow()


class PlanetariumOptionsFlow(OptionsFlow):
    """Change the options."""

    async def async_step_init(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        """Show the form with the current choices."""
        if user_input is not None:
            return self.async_create_entry(data=user_input)
        return self.async_show_form(
            step_id="init",
            data_schema=self.add_suggested_values_to_schema(
                SCHEMA, self.config_entry.options
            ),
        )
