# Copyright (C) 2026 spikesch
# SPDX-License-Identifier: GPL-3.0-or-later
# Additional terms (GPL-3.0 section 7 b): see ADDITIONAL-TERMS.md

"""Which weather the glass card shows beside the solar panel.

Home Assistant sets up Met.no for the home location by itself; other weather
services (Open-Meteo, MeteoSwiss, DWD ...) only if the user adds them. The setup
dialog asks which one to use. Stored in entry.options as an entity id or
WEATHER_NONE; missing means "pick one by itself" (see the card's weather.ts).
"""

from __future__ import annotations

from homeassistant.core import HomeAssistant
from homeassistant.helpers import entity_registry as er
from homeassistant.loader import async_get_integration

from .const import WEATHER_NONE

HOME_PLATFORM = "met"  # Home Assistant's own weather (Met.no), set up on onboarding


async def weather_choices(hass: HomeAssistant, german: bool) -> list[dict[str, str]]:
    """The weather entities there are (Home Assistant's own first), then "none"."""
    reg = er.async_get(hass)
    found: list[tuple[bool, str, str]] = []
    for state in hass.states.async_all("weather"):
        entry = reg.async_get(state.entity_id)
        platform = entry.platform if entry else ""
        own = platform == HOME_PLATFORM
        if own:
            source = "Met.no – von Home Assistant" if german else "Met.no – Home Assistant's own"
        else:
            try:
                source = (await async_get_integration(hass, platform)).name if platform else ""
            except Exception:  # noqa: BLE001 - unknown or removed integration: show its id
                source = platform
        name = state.attributes.get("friendly_name") or state.entity_id
        found.append((own, state.entity_id, f"{source}: {name}" if source else name))
    found.sort(key=lambda f: (not f[0], f[2].lower()))
    none = "Kein Wetter anzeigen" if german else "Show no weather"
    return [{"value": e, "label": label} for _, e, label in found] + [{"value": WEATHER_NONE, "label": none}]


def default_weather(choices: list[dict[str, str]]) -> str:
    """Home Assistant's own weather if there is one, else the first one, else none."""
    return choices[0]["value"]
