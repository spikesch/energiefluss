# Copyright (C) 2026 spikesch
# SPDX-License-Identifier: GPL-3.0-or-later
# Additional terms (GPL-3.0 section 7 b): see ADDITIONAL-TERMS.md

"""Config flow: a name and a few yes/no questions, nothing more.

For every "yes" the best detected sensors are applied straight away, so the card
already shows the system roughly. If the energy dashboard is set up, its sensors
can be taken over as well (they win over the guesses). The Wattrio page then
opens its settings and goes through them section by section (each one saved and
ticked off on its own).
"""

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
    SelectSelector,
    SelectSelectorConfig,
    SelectSelectorMode,
    TextSelector,
)

from .const import (
    CONF_BATTERIES,
    CONF_ENERGY_PERIOD,
    CONF_LOOK,
    CONF_SOLAR_STRINGS,
    CONF_TOPICS,
    CONF_WEATHER,
    DOMAIN,
    FIRST_SETUP,
    LOOK_GLASS,
    MAX_BATTERIES,
    MAX_STRINGS,
    PANEL_URL_PATH,
    PERIOD_MIDNIGHT,
    TOPICS,
)
from .detect import choices, options_from_choices
from .discovery import describe, energy_options, energy_preferences, suggestions
from .schema import normalize_options
from .weather_source import default_weather, weather_choices

CONF_NAME = "name"
CONF_FROM_ENERGY = "energy_dashboard"

# options that describe the grid connection: taken together from one source
GRID_KEYS = ("grid_mode", "grid_power", "grid_invert", "grid_import_power", "grid_export_power")

# which detected items belong to which topic ("grid" is always applied)
TOPIC_KEYS: dict[str, tuple[str, ...]] = {
    "grid": ("grid", "home_power", "grid_import_today", "grid_export_today"),
    "battery": ("battery_",),
    "solar": ("solar_", "solar_today", "solar_forecast_remaining"),
    "tariff": ("grid_price",),
    "wallbox": ("wallbox_power", "wallbox_soc"),
}


def _in_topic(key: str, topic: str) -> bool:
    return any(key == k or (k.endswith("_") and key.startswith(k)) for k in TOPIC_KEYS[topic])


def with_energy(raw: dict[str, Any], energy: dict[str, Any]) -> dict[str, Any]:
    """The energy dashboard's sensors over the guesses; the guesses fill the gaps."""
    if not energy:
        return raw
    if any(k in energy for k in GRID_KEYS):
        raw = {k: v for k, v in raw.items() if k not in GRID_KEYS}
    return {**raw, **energy}


def starting_options(
    found: list[dict[str, Any]], topics: list[str], energy: dict[str, Any] | None = None
) -> dict[str, Any]:
    """Best guesses for the chosen topics; the user checks them section by section."""
    wanted = ["grid", *topics]
    selected = [c["key"] for c in found if c["default"] and any(_in_topic(c["key"], t) for t in wanted)]
    raw = with_energy(options_from_choices(found, selected), energy or {})
    if raw.get(CONF_SOLAR_STRINGS):
        raw[CONF_SOLAR_STRINGS] = raw[CONF_SOLAR_STRINGS][:MAX_STRINGS]
    if raw.get(CONF_BATTERIES):
        raw[CONF_BATTERIES] = raw[CONF_BATTERIES][:MAX_BATTERIES]
    base = {CONF_TOPICS: topics, CONF_LOOK: LOOK_GLASS, CONF_ENERGY_PERIOD: PERIOD_MIDNIGHT}
    # never fail the setup for a guess: drop what does not fit
    no_batteries = {k: v for k, v in raw.items() if k != CONF_BATTERIES}
    no_relations = {k: v for k, v in no_batteries.items() if k not in ("load_parents", "load_names")}
    for attempt in (raw, no_batteries, no_relations, {}):
        try:
            return normalize_options({**attempt, **base})
        except vol.Invalid:
            continue
    return normalize_options(base)


class EnergieflussConfigFlow(ConfigFlow, domain=DOMAIN):
    """Name and what the system has."""

    VERSION = 1

    def __init__(self) -> None:
        self._energy: dict[str, Any] | None = None
        self._energy_read = False
        self._weather: list[dict[str, str]] = []

    async def async_step_user(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        german = (self.hass.config.language or "").lower().startswith("de")
        if not self._energy_read:
            self._energy = await energy_preferences(self.hass)
            self._weather = await weather_choices(self.hass, german)
            self._energy_read = True
        if user_input is not None:
            topics = [t for t in TOPICS if user_input.get(t)]
            energy: dict[str, Any] = {}
            if self._energy and user_input.get(CONF_FROM_ENERGY):
                energy, energy_topics = energy_options(self.hass, self._energy)
                topics = [t for t in TOPICS if t in topics or t in energy_topics]
            found = choices(suggestions(self.hass), lambda e: describe(self.hass, e), german)
            options = starting_options(found, topics, energy)
            if user_input.get(CONF_WEATHER):
                options[CONF_WEATHER] = user_input[CONF_WEATHER]
            return self.async_create_entry(
                title=user_input[CONF_NAME].strip() or "Wattrio",
                data={FIRST_SETUP: True},
                options=options,
            )
        schema: dict[Any, Any] = {vol.Required(CONF_NAME, default="Wattrio"): TextSelector()}
        if self._energy:
            # only offered when the energy dashboard is set up
            schema[vol.Optional(CONF_FROM_ENERGY, default=True)] = BooleanSelector()
        schema.update({vol.Optional(t, default=False): BooleanSelector() for t in TOPICS})
        if len(self._weather) > 1:
            # only asked when there is a weather service to choose (besides "none")
            schema[vol.Optional(CONF_WEATHER, default=default_weather(self._weather))] = SelectSelector(
                SelectSelectorConfig(options=self._weather, mode=SelectSelectorMode.DROPDOWN)
            )
        return self.async_show_form(step_id="user", data_schema=vol.Schema(schema))

    @staticmethod
    @callback
    def async_get_options_flow(config_entry: ConfigEntry) -> OptionsFlow:
        return EnergieflussOptionsFlow()


class EnergieflussOptionsFlow(OptionsFlow):
    """'Konfigurieren' only points to the visual editor."""

    async def async_step_init(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        if user_input is not None:
            return self.async_create_entry(data=dict(self.config_entry.options))
        return self.async_show_form(
            step_id="init",
            description_placeholders={"url": f"/{PANEL_URL_PATH}?entry={self.config_entry.entry_id}"},
        )
