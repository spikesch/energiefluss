# Copyright (C) 2026 spikesch
# SPDX-License-Identifier: GPL-3.0-or-later
# Additional terms (GPL-3.0 section 7 b): see ADDITIONAL-TERMS.md

"""Sensors provided by Energiefluss."""

from __future__ import annotations

from collections.abc import Callable
from dataclasses import dataclass

from homeassistant.components.sensor import (
    SensorDeviceClass,
    SensorEntity,
    SensorEntityDescription,
    SensorStateClass,
)
from homeassistant.config_entries import ConfigEntry
from homeassistant.const import PERCENTAGE, UnitOfEnergy, UnitOfPower
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers.device_registry import DeviceInfo
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback

from .calc import Result
from .const import (
    CONF_BATTERY_NAME,
    CONF_LOAD_NAMES,
    DOMAIN,
    ENERGY_TOTALS,
    PERIOD_ROLLING as ROLLING_24H,
    total_today_unique_id,
    load_today_unique_id,
)
from .features import wanted_power_sensors, wanted_totals
from .hub import EnergieflussHub

@dataclass(frozen=True, kw_only=True)
class EfSensorDescription(SensorEntityDescription):
    """Sensor description with a function that picks the value from a Result."""

    value_fn: Callable[[Result], float | None]


def _power(key: str, fn: Callable[[Result], float | None]) -> EfSensorDescription:
    return EfSensorDescription(
        key=key,
        translation_key=key,
        device_class=SensorDeviceClass.POWER,
        state_class=SensorStateClass.MEASUREMENT,
        native_unit_of_measurement=UnitOfPower.WATT,
        suggested_display_precision=0,
        value_fn=fn,
    )


GLOBAL_SENSORS: tuple[EfSensorDescription, ...] = (
    _power("solar_power", lambda r: r.solar_power),
    _power("grid_power", lambda r: r.grid_power),
    _power("grid_import", lambda r: r.grid_import),
    _power("grid_export", lambda r: r.grid_export),
    _power("home_power", lambda r: r.home_power),
    _power("fixed_power", lambda r: r.fixed_power),
    _power("flexible_power", lambda r: r.flexible_power),
    _power("backup_power", lambda r: r.backup_power),
    _power("wallbox_power", lambda r: r.wallbox_power),
    _power("unmeasured_power", lambda r: r.unmeasured_power),
    _power("surplus", lambda r: r.surplus),
)

BATTERY_TOTAL_SENSORS: tuple[EfSensorDescription, ...] = (
    _power("battery_power", lambda r: r.battery_power),
    EfSensorDescription(
        key="battery_soc",
        translation_key="battery_soc",
        device_class=SensorDeviceClass.BATTERY,
        state_class=SensorStateClass.MEASUREMENT,
        native_unit_of_measurement=PERCENTAGE,
        suggested_display_precision=0,
        value_fn=lambda r: r.battery_soc,
    ),
    EfSensorDescription(
        key="battery_energy",
        translation_key="battery_energy",
        device_class=SensorDeviceClass.ENERGY_STORAGE,
        state_class=SensorStateClass.MEASUREMENT,
        native_unit_of_measurement=UnitOfEnergy.KILO_WATT_HOUR,
        suggested_display_precision=2,
        value_fn=lambda r: r.battery_energy_kwh,
    ),
)


def _battery_sensors(index: int) -> tuple[EfSensorDescription, ...]:
    i = index - 1

    def pick(values: list[float | None]) -> float | None:
        return values[i] if i < len(values) else None

    return (
        EfSensorDescription(
            key=f"battery_{index}_power",
            translation_key="battery_n_power",
            device_class=SensorDeviceClass.POWER,
            state_class=SensorStateClass.MEASUREMENT,
            native_unit_of_measurement=UnitOfPower.WATT,
            suggested_display_precision=0,
            value_fn=lambda r: pick(r.battery_powers),
        ),
        EfSensorDescription(
            key=f"battery_{index}_soc",
            translation_key="battery_n_soc",
            device_class=SensorDeviceClass.BATTERY,
            state_class=SensorStateClass.MEASUREMENT,
            native_unit_of_measurement=PERCENTAGE,
            suggested_display_precision=0,
            value_fn=lambda r: pick(r.battery_socs),
        ),
    )


async def async_setup_entry(
    hass: HomeAssistant,
    entry: ConfigEntry,
    async_add_entities: AddConfigEntryEntitiesCallback,
) -> None:
    """Create sensors for a config entry."""
    hub: EnergieflussHub = entry.runtime_data
    power_keys = wanted_power_sensors(hub.config)
    entities: list[SensorEntity] = [EfSensor(hub, d) for d in GLOBAL_SENSORS if d.key in power_keys]

    batteries = hub.batteries
    if batteries:
        entities += [EfSensor(hub, d) for d in BATTERY_TOTAL_SENSORS]
    for index, bat in enumerate(batteries, start=1):
        name = bat.get(CONF_BATTERY_NAME) or f"Batterie {index}"
        entities += [EfSensor(hub, d, {"name": name}) for d in _battery_sensors(index)]

    totals = wanted_totals(hub.config)
    entities += [
        EfEnergySensor(hub, key, total_today_unique_id(hub.entry.entry_id, name), name)
        for key, (_attr, name) in ENERGY_TOTALS.items()
        if name in totals
    ]
    reg = er.async_get(hass)
    own_names = hub.config.get(CONF_LOAD_NAMES) or {}
    entities += [
        EfEnergySensor(
            hub,
            e,
            load_today_unique_id(hub.entry.entry_id, e),
            "load",
            {"name": own_names.get(e) or _friendly(hass, reg, e)},
        )
        for e in hub.loads()
    ]

    # Sensors of parts that are no longer set up would stay as "unavailable".
    keep = {e.unique_id for e in entities}
    for old in er.async_entries_for_config_entry(reg, entry.entry_id):
        if old.domain == "sensor" and old.unique_id not in keep:
            reg.async_remove(old.entity_id)

    async_add_entities(entities)



def _friendly(hass: HomeAssistant, reg: er.EntityRegistry, entity_id: str) -> str:
    """Display name of a source entity (state may not exist yet at startup)."""
    if (state := hass.states.get(entity_id)) and state.name:
        return state.name
    if (entry := reg.async_get(entity_id)) and (entry.name or entry.original_name):
        return entry.name or entry.original_name  # type: ignore[return-value]
    return entity_id.split(".", 1)[1]


def _device(hub: EnergieflussHub) -> DeviceInfo:
    return DeviceInfo(
        identifiers={(DOMAIN, hub.entry.entry_id)},
        name=hub.entry.title,
        manufacturer="Wattrio",
        model="Energiefluss",
    )


class EfSensor(SensorEntity):
    """A sensor whose value comes from the hub's current Result."""

    _attr_has_entity_name = True
    _attr_should_poll = False
    entity_description: EfSensorDescription

    def __init__(
        self,
        hub: EnergieflussHub,
        description: EfSensorDescription,
        placeholders: dict[str, str] | None = None,
    ) -> None:
        self._hub = hub
        self.entity_description = description
        self._attr_unique_id = f"{hub.entry.entry_id}_{description.key}"
        if placeholders:
            self._attr_translation_placeholders = placeholders
        self._attr_device_info = _device(hub)

    @property
    def native_value(self) -> float | None:
        return self.entity_description.value_fn(self._hub.result)

    @property
    def available(self) -> bool:
        return self.native_value is not None

    async def async_added_to_hass(self) -> None:
        self.async_on_remove(self._hub.async_add_listener(self._handle_update))

    @callback
    def _handle_update(self) -> None:
        self.async_write_ha_state()


class EfEnergySensor(SensorEntity):
    """Energy of one load (or the whole house) today, since midnight.

    Its state always counts since midnight, so it keeps one state class and one
    set of long-term statistics, whatever the card shows. The last 24 hours, a
    window that contains today, come along as the attribute ``last_24h``; the
    card shows that one when the instance is set to "rolling 24 h".
    """

    _attr_has_entity_name = True
    # changes every few seconds: not worth a recorded attribute row each time
    _unrecorded_attributes = frozenset({"last_24h"})
    _attr_should_poll = False
    _attr_device_class = SensorDeviceClass.ENERGY
    _attr_native_unit_of_measurement = UnitOfEnergy.KILO_WATT_HOUR
    _attr_suggested_display_precision = 2

    def __init__(
        self,
        hub: EnergieflussHub,
        key: str,
        unique_id: str,
        translation_key: str,
        placeholders: dict[str, str] | None = None,
    ) -> None:
        self._hub = hub
        self._key = key
        self._attr_unique_id = unique_id
        self._attr_translation_key = f"{translation_key}_today"
        if placeholders:
            self._attr_translation_placeholders = placeholders
        self._attr_state_class = SensorStateClass.TOTAL_INCREASING
        self._attr_device_info = _device(hub)

    @property
    def native_value(self) -> float:
        return round(self._hub.energy_kwh(self._key), 4)

    @property
    def extra_state_attributes(self) -> dict[str, str | float]:
        attrs: dict[str, str | float] = {
            "period": self._hub.energy_period,
            "last_24h": round(self._hub.energy_kwh(self._key, ROLLING_24H), 4),
        }
        if self._key not in ENERGY_TOTALS:
            attrs["source"] = self._key
        return attrs

    async def async_added_to_hass(self) -> None:
        self.async_on_remove(self._hub.async_add_energy_listener(self.async_write_ha_state))
