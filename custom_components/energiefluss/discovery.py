# Copyright (C) 2026 spikesch
# SPDX-License-Identifier: GPL-3.0-or-later
# Additional terms (GPL-3.0 section 7 b): see ADDITIONAL-TERMS.md

"""Collect the sensors of this Home Assistant for the automatic detection."""

from __future__ import annotations

import logging
from typing import Any

from homeassistant.core import HomeAssistant
from homeassistant.helpers import device_registry as dr, entity_registry as er

from .detect import EnergyLookup, SensorInfo, has_energy_config, options_from_energy, suggest
from .usage_ha import _energy, _helpers

_LOGGER = logging.getLogger(__name__)


def sensor_infos(hass: HomeAssistant) -> list[SensorInfo]:
    ent_reg = er.async_get(hass)
    dev_reg = dr.async_get(hass)
    sensors: list[SensorInfo] = []
    for state in hass.states.async_all("sensor"):
        entry = ent_reg.async_get(state.entity_id)
        device = dev_reg.async_get(entry.device_id) if entry and entry.device_id else None
        sensors.append(
            SensorInfo(
                entity_id=state.entity_id,
                name=state.name,
                platform=entry.platform if entry else None,
                device_id=entry.device_id if entry else None,
                device_name=(device.name_by_user or device.name) if device else None,
                unit=state.attributes.get("unit_of_measurement"),
                device_class=state.attributes.get("device_class"),
                state=state.state,
            )
        )
    return sensors


def suggestions(hass: HomeAssistant) -> dict[str, Any]:
    return suggest(sensor_infos(hass))


async def energy_preferences(hass: HomeAssistant) -> dict[str, Any] | None:
    """The energy dashboard's configuration, None if it is not set up (or not readable)."""
    try:
        prefs = await _energy(hass)
    except Exception:  # noqa: BLE001 - internal interface, the setup works without it
        _LOGGER.warning("Cannot read the energy dashboard", exc_info=True)
        return None
    return prefs if has_energy_config(prefs) else None


def energy_options(hass: HomeAssistant, prefs: dict[str, Any] | None) -> tuple[dict[str, Any], list[str]]:
    """Raw options and topics taken from the energy dashboard (see detect.options_from_energy)."""
    if not prefs:
        return {}, []
    ent_reg = er.async_get(hass)
    dev_reg = dr.async_get(hass)
    look = EnergyLookup()
    for s in sensor_infos(hass):
        look.names[s.entity_id] = s.name
        if s.is_power:
            look.power_sensors.add(s.entity_id)
    for entry in ent_reg.entities.values():
        if entry.device_id:
            look.device_of[entry.entity_id] = entry.device_id
            if entry.device_id not in look.device_names and (device := dev_reg.async_get(entry.device_id)):
                look.device_names[entry.device_id] = device.name_by_user or device.name or ""
    try:
        for helper in _helpers(hass):
            if len(helper.sources) == 1:
                look.source_of.update({out: helper.sources[0] for out in helper.outputs})
    except Exception:  # noqa: BLE001 - optional: without it only devices are followed
        _LOGGER.debug("Cannot read the helpers", exc_info=True)
    try:
        return options_from_energy(prefs, look)
    except Exception:  # noqa: BLE001 - never fail the setup for a guess
        _LOGGER.warning("Cannot use the energy dashboard's sensors", exc_info=True)
        return {}, []


def describe(hass: HomeAssistant, entity_id: str) -> str:
    """'Name (value unit)' so the user recognises the sensor."""
    state = hass.states.get(entity_id)
    if state is None:
        return entity_id
    value = state.state
    try:
        number = float(value)
        value = f"{number:.0f}" if abs(number) >= 10 else f"{number:.2g}"
    except ValueError:
        pass
    unit = state.attributes.get("unit_of_measurement") or ""
    return f"{state.name} ({value} {unit})".replace(" )", ")")
