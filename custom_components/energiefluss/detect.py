# Copyright (C) 2026 spikesch
# SPDX-License-Identifier: GPL-3.0-or-later
# Additional terms (GPL-3.0 section 7 b): see ADDITIONAL-TERMS.md

"""Suggest sensors for an Energiefluss instance.

Pure logic (no Home Assistant imports) so it can be unit-tested. The caller
passes a flat description of every sensor; we recognise well-known
integrations by platform (Tibber, Solcast, Forecast.Solar, ...) and fall back
to units, device classes and typical German/English names.
"""

from __future__ import annotations

import re
from collections import defaultdict
from collections.abc import Callable
from dataclasses import dataclass, field
from typing import Any

POWER_UNITS = {"W", "kW", "MW"}
ENERGY_UNITS = {"Wh", "kWh", "MWh"}

# Platforms whose sensors are never energy sources/loads of the house.
IGNORED_PLATFORMS = {"energiefluss", "mobile_app", "sun", "backup", "hassio", "speedtestdotnet"}

KW_SOLAR = r"\b(pv|solar|photovolt\w*|wechselrichter|inverter|mppt|string\d*|dach)\b|^pv|pv\b"
KW_BATTERY = (
    r"batter\w*|akku\w*|speicher\w*|storage|bms|senec|zendure|hyper\s?2000|sonnen|byd|pylontech|e3dc|varta|"
    r"solix|marstek|powerwall"
)
KW_GRID = r"\b(netz\w*|grid|zähler\w*|zaehler\w*|smart\s?meter|meter|stromzähler|tibber|hausanschluss)\b"
KW_IMPORT = r"bezug|import|consumption|verbrauch|purchase|gekauft|\bkauf"
KW_EXPORT = r"einspeis\w*|export|production|produktion|feed.?in|verkauf|sold"
KW_CHARGE = r"(?<!ent)lade\w*|(?<!dis)charg\w*|\bin\b|input"
KW_DISCHARGE = r"entlade\w*|discharg\w*|\bout\b|output"
KW_SOC = r"\bsoc\b|state.of.charge|ladezustand|ladestand|füllstand|fuellstand|level|electric.level|charge.percent"
KW_WALLBOX = r"wallbox|wall.box|ladestation|ladepunkt|charger|charging.station|evcc|go.?e|easee|keba|openwb|wallbe|zappi|pulsar"
KW_CAR = r"\b(auto|car|fahrzeug|vehicle|tesla|ev|e-?auto|elektroauto|id\.?\d|zoe|model\s?[3sxy])\b"
KW_HOME = r"\b(haus|house|home|hausverbrauch|gesamtverbrauch|load|consumption)\b"
KW_PRICE = r"preis|price|tarif"
KW_FORECAST = r"remaining|verbleib\w*|rest\b|forecast|prognose"
KW_TODAY = r"heute|today|daily|tages\w*|accumulated"
# not a PV generator although the name says PV/solar (grid, consumption, limits, ...)
KW_NOT_SOLAR = (
    r"netz\w*|grid|verbrauch\w*|consumption|load|max\w*|limit\w*|grenz\w*|soll|target|setpoint|"
    r"überschuss|ueberschuss|surplus|export|einspeis\w*|zu akku|to battery|akku|batter\w*"
)
KW_STRING = r"string|mppt|solar\s?\d|\bdc\s?\d|\(\d\)|\bpv\s?\d"
# helpers that mention a battery but are no battery power
KW_NOT_BATTERY = (
    r"standby|eigenverbrauch|verbrauch\w*|hauslast|house|home|überschuss|ueberschuss|surplus|max\w*|limit\w*|"
    r"soll|target|setpoint|ziel\w*|gesamt|total"
)
MAX_SOLAR = 8
MAX_BATTERIES = 5  # same limit as the editor


@dataclass
class SensorInfo:
    """What the detector needs to know about one sensor entity."""

    entity_id: str
    name: str
    platform: str | None = None
    device_id: str | None = None
    device_name: str | None = None
    unit: str | None = None
    device_class: str | None = None
    state: str | None = None  # None: unknown to the caller (tests), counts as alive

    @property
    def alive(self) -> bool:
        return self.state not in ("unavailable", "unknown")

    @property
    def text(self) -> str:
        return f"{self.entity_id} {self.name} {self.device_name or ''}".lower().replace("_", " ")

    def has(self, pattern: str) -> bool:
        return re.search(pattern, self.text) is not None

    def name_has(self, pattern: str) -> bool:
        """Match the display name only, ignoring remarks in parentheses."""
        name = re.sub(r"\(.*?\)", " ", self.name.lower())
        return re.search(pattern, name) is not None

    @property
    def is_power(self) -> bool:
        return self.unit in POWER_UNITS or self.device_class == "power"

    @property
    def is_energy(self) -> bool:
        return self.unit in ENERGY_UNITS or self.device_class == "energy"

    @property
    def is_percent(self) -> bool:
        return self.unit == "%"


def _base(s: SensorInfo) -> str:
    """Name without words describing the measured quantity; groups a device's sensors."""
    if s.device_id:
        return f"dev:{s.device_id}"
    words = re.sub(
        rf"{KW_CHARGE}|{KW_DISCHARGE}|{KW_SOC}|leistung|power|soc|w\b|kw\b|\(.*?\)",
        " ",
        s.name.lower(),
    )
    return "name:" + " ".join(words.split())


def _number(state: str | None) -> float | None:
    try:
        return float(state) if state is not None else None
    except ValueError:
        return None


def _suggestion(value: Any, source: str) -> dict[str, Any]:
    return {"value": value, "source": source}


def suggest(sensors: list[SensorInfo]) -> dict[str, Any]:
    """Return suggestions per editor field (only what was found)."""
    sensors = [s for s in sensors if s.platform not in IGNORED_PLATFORMS and s.alive]
    # sensors of real devices before helpers (template, group, ...) of the same kind
    sensors.sort(key=lambda s: s.device_id is None)
    used: set[str] = set()
    out: dict[str, Any] = {}

    power = [s for s in sensors if s.is_power]
    energy = [s for s in sensors if s.is_energy]

    # -- grid ---------------------------------------------------------------
    grid_power = [s for s in power if s.platform == "tibber" or s.has(KW_GRID)]
    imp = [s for s in grid_power if s.has(KW_IMPORT) or (s.platform == "tibber" and not s.has(KW_EXPORT))]
    exp = [s for s in grid_power if s.has(KW_EXPORT)]
    if imp and exp:
        src = "Tibber" if imp[0].platform == "tibber" else "Name"
        out["grid"] = _suggestion(
            {"grid_mode": "split", "grid_import_power": imp[0].entity_id, "grid_export_power": exp[0].entity_id},
            src,
        )
        used.update({imp[0].entity_id, exp[0].entity_id})
    else:
        combined = [s for s in grid_power if not s.has(KW_EXPORT) and not s.has(KW_IMPORT)] or imp
        if combined:
            out["grid"] = _suggestion({"grid_mode": "combined", "grid_power": combined[0].entity_id}, "Name")
            used.add(combined[0].entity_id)

    price = [s for s in sensors if "/kwh" in (s.unit or "").lower() and (s.platform == "tibber" or s.has(KW_PRICE))]
    price.sort(key=lambda s: (s.platform != "tibber", s.has(KW_EXPORT)))
    if price and not price[0].has(KW_EXPORT):
        out["grid_price"] = _suggestion(price[0].entity_id, "Tibber" if price[0].platform == "tibber" else "Name")

    grid_energy = [
        s
        for s in energy
        if (s.platform == "tibber" or s.has(KW_GRID) or s.has(r"einspeis\w*|bezug")) and s.has(KW_TODAY)
    ]
    for key, kw in (("grid_import_today", KW_IMPORT), ("grid_export_today", KW_EXPORT)):
        found = [s for s in grid_energy if s.has(kw)]
        if key == "grid_import_today":
            found = [s for s in found if not s.has(KW_EXPORT)]
        if found:
            out[key] = _suggestion(found[0].entity_id, "Tibber" if found[0].platform == "tibber" else "Name")

    # -- solar --------------------------------------------------------------
    solar = [
        s
        for s in power
        if s.entity_id not in used
        and s.has(KW_SOLAR)
        and not s.has(KW_BATTERY)
        and not s.has(KW_FORECAST)
        and not s.name_has(KW_NOT_SOLAR)
    ]
    # a total next to its own strings counts the same power twice: keep the strings
    strings = [s for s in solar if s.has(KW_STRING)]
    if strings:
        solar = strings
    if solar:
        out["solar_strings"] = _suggestion([s.entity_id for s in solar[:MAX_SOLAR]], "Name")
        used.update(s.entity_id for s in solar)
    forecast = [
        s
        for s in energy
        if s.has(KW_FORECAST)
        and (s.platform in ("solcast_solar", "forecast_solar") or s.has(KW_SOLAR))
        and s.has(r"remaining|verbleib\w*|rest\b")
    ]
    if forecast:
        src = "Solcast" if forecast[0].platform == "solcast_solar" else "Name"
        out["solar_forecast_remaining"] = _suggestion(forecast[0].entity_id, src)
    solar_today = [
        s
        for s in energy
        if s.has(KW_SOLAR) and s.has(KW_TODAY) and not s.has(KW_FORECAST) and not s.name_has(KW_NOT_SOLAR)
    ]
    if solar_today:
        out["solar_today"] = _suggestion(solar_today[0].entity_id, "Name")

    # -- batteries (grouped per device or per name without the quantity) ------------
    groups: dict[str, dict[str, SensorInfo]] = defaultdict(dict)
    for s in power:
        if (
            s.entity_id in used
            or not s.has(KW_BATTERY)
            or s.has(KW_CAR)
            or s.has(KW_WALLBOX)
            or s.name_has(KW_SOLAR)
            or s.name_has(KW_NOT_BATTERY)
        ):
            continue
        c, d = s.name_has(KW_CHARGE), s.name_has(KW_DISCHARGE)
        kind = "power" if c == d else "charge" if c else "discharge"
        groups[_base(s)].setdefault(kind, s)
    socs = [
        s
        for s in sensors
        if s.is_percent
        and not s.has(KW_CAR)
        and (s.device_class == "battery" or s.has(KW_SOC))
        and (s.has(KW_BATTERY) or s.has(KW_SOC))
    ]
    batteries = []
    used_socs: set[str] = set()
    soc_levels: set[float | None] = set()
    for base, parts in groups.items():
        soc = next((s for s in socs if _base(s) == base and s.entity_id not in used_socs), None)
        split = "charge" in parts and "discharge" in parts
        if soc is None and not split:
            continue  # a lone power value is rarely a battery (helpers, managers, ...)
        if base.startswith("name:") and any(b["source"] == "Gerät" for b in batteries):
            continue  # helpers only when no battery device was found
        first = next(iter(parts.values()))
        cleaned = re.sub(
            rf"\(.*?\)|{KW_DISCHARGE}|{KW_CHARGE}|leistung|power", " ", first.name, flags=re.IGNORECASE
        )
        name = first.device_name or " ".join(cleaned.split()) or first.name
        bat: dict[str, Any] = {"name": name}
        if "charge" in parts or "discharge" in parts:
            bat["mode"] = "split"
            if "charge" in parts:
                bat["charge_power"] = parts["charge"].entity_id
            if "discharge" in parts:
                bat["discharge_power"] = parts["discharge"].entity_id
        else:
            bat["mode"] = "combined"
            bat["power"] = parts["power"].entity_id
        item = _suggestion(bat, "Gerät" if base.startswith("dev:") else "Name")
        if soc:
            bat["soc"] = soc.entity_id
            used_socs.add(soc.entity_id)
            level = _number(soc.state)
            # the same battery seen through a second integration (cloud + local, proxy, ...)
            if level is not None and 0 < level < 100 and level in soc_levels:
                item["duplicate"] = True
            soc_levels.add(level)
        used.update(s.entity_id for s in parts.values())
        batteries.append(item)
    if batteries:
        out["batteries"] = batteries

    # -- wallbox / EV charger and the car's state of charge --------------------------------
    wallbox = [s for s in power if s.entity_id not in used and s.has(KW_WALLBOX)]
    if wallbox:
        out["wallbox_power"] = _suggestion(wallbox[0].entity_id, wallbox[0].platform or "Name")
        used.add(wallbox[0].entity_id)
    car_soc = [s for s in sensors if s.is_percent and s.has(KW_CAR) and (s.device_class == "battery" or s.has(KW_SOC))]
    if car_soc:
        out["wallbox_soc"] = _suggestion(car_soc[0].entity_id, car_soc[0].platform or "Name")

    # -- measured house consumption ----------------------------------------------------
    home = [s for s in power if s.entity_id not in used and s.has(KW_HOME) and not s.has(KW_GRID)]
    if home:
        out["home_power"] = _suggestion(home[0].entity_id, "Name")
        used.add(home[0].entity_id)

    # -- remaining power sensors: candidates for loads ------------------------------------
    # grouped: by integration, then by device, then by name (all EcoFlow together, ...)
    candidates = [
        s
        for s in power
        if s.entity_id not in used
        and not s.has(KW_SOLAR)
        and not s.has(KW_BATTERY)
        and not s.has(KW_GRID)
        and not s.has(KW_WALLBOX)
    ]
    candidates.sort(key=lambda s: ((s.platform or "~").lower(), (s.device_name or "~").lower(), s.name.lower()))
    out["loads"] = [{"entity": s.entity_id, "name": s.name, "source": s.platform or ""} for s in candidates]
    return out


# Suggestions that hold one entity id and map 1:1 to an option of the same name
# (same list as the editor's "apply all").
SCALAR_KEYS = (
    "solar_today",
    "solar_forecast_remaining",
    "grid_price",
    "grid_import_today",
    "grid_export_today",
    "home_power",
    "wallbox_power",
    "wallbox_soc",
)


def options_from_suggestions(sg: dict[str, Any]) -> dict[str, Any]:
    """Turn suggest() output into raw options (loads stay unsorted: the user decides)."""
    opts: dict[str, Any] = {}
    if sg.get("solar_strings"):
        opts["solar_strings"] = list(sg["solar_strings"]["value"])
    if sg.get("grid"):
        opts.update(sg["grid"]["value"])
    for key in SCALAR_KEYS:
        if sg.get(key):
            opts[key] = sg[key]["value"]
    batteries = [dict(b["value"]) for b in sg.get("batteries") or [] if not b.get("duplicate")][:MAX_BATTERIES]
    if batteries:
        opts["batteries"] = batteries
    return opts


def choices(sg: dict[str, Any], describe: Callable[[str], str], german: bool = True) -> list[dict[str, Any]]:
    """Every found item as a checkbox for the setup dialog.

    Each choice: key, label, whether it is ticked by default, and the options it adds.
    ``describe`` turns an entity id into "Name (value unit)".
    """
    t = (lambda de, en: de) if german else (lambda de, en: en)
    out: list[dict[str, Any]] = []
    for i, e in enumerate((sg.get("solar_strings") or {}).get("value") or []):
        out.append({"key": f"solar_{i}", "label": f"☀️ PV: {describe(e)}", "default": True, "add": {"solar_strings": [e]}})
    if grid := (sg.get("grid") or {}).get("value"):
        ids = [grid.get(k) for k in ("grid_power", "grid_import_power", "grid_export_power")]
        text = " / ".join(describe(i) for i in ids if i)
        out.append({"key": "grid", "label": f"🔌 {t('Netz', 'Grid')}: {text}", "default": True, "add": dict(grid)})
    picked = 0
    for i, bat in enumerate(sg.get("batteries") or []):
        b = bat["value"]
        ids = [b.get(k) for k in ("power", "charge_power", "discharge_power", "soc")]
        text = ", ".join(describe(x) for x in ids if x)
        default = not bat.get("duplicate") and picked < MAX_BATTERIES
        picked += default
        note = t(" – vermutlich dieselbe Batterie wie oben", " – probably the same battery as above") if bat.get("duplicate") else ""
        out.append(
            {
                "key": f"battery_{i}",
                "label": f"🔋 {b.get('name', t('Batterie', 'Battery'))}: {text}{note}",
                "default": default,
                "add": {"batteries": [dict(b)]},
            }
        )
    for key, icon, de, en in (
        ("home_power", "🏠", "Hausverbrauch", "House consumption"),
        ("wallbox_power", "🚗", "Wallbox", "Wallbox"),
        ("wallbox_soc", "🚗", "Ladestand Auto", "Car state of charge"),
        ("grid_price", "💶", "Strompreis", "Electricity price"),
        ("solar_today", "☀️", "PV-Ertrag heute", "PV yield today"),
        ("solar_forecast_remaining", "☀️", "PV-Prognose Rest heute", "PV forecast rest of today"),
        ("grid_import_today", "🔌", "Netzbezug heute", "Grid import today"),
        ("grid_export_today", "🔌", "Einspeisung heute", "Grid export today"),
    ):
        if item := sg.get(key):
            out.append({"key": key, "label": f"{icon} {t(de, en)}: {describe(item['value'])}", "default": True, "add": {key: item["value"]}})
    return out


def options_from_choices(found: list[dict[str, Any]], selected: list[str]) -> dict[str, Any]:
    """Merge the options of the ticked choices."""
    opts: dict[str, Any] = {}
    for c in found:
        if c["key"] not in selected:
            continue
        for k, v in c["add"].items():
            if isinstance(v, list):
                opts[k] = [*opts.get(k, []), *v]
            else:
                opts[k] = v
    return opts


# -- the energy dashboard of Home Assistant ------------------------------------------------
# Loads whose time of use one can choose (see "Zusatzverbraucher" in the README).
KW_FLEXIBLE = (
    r"wasch\w*|washer|washing|trockner|dryer|spül\w*|spuel\w*|geschirr\w*|dishwasher|pool|"
    r"warmwasser|boiler|heizstab|klima\w*|air.?con\w*"
)
ENERGY_MAX_STRINGS = 4  # the glass card's panel has four fields (const.MAX_STRINGS)
ENERGY_MAX_CHAIN = 3  # power -> Riemann sum -> utility meter
ENERGY_TOPICS = ("battery", "solar", "tariff", "wallbox")  # same order as const.TOPICS


@dataclass
class EnergyLookup:
    """What is needed to find the power sensor behind an energy counter."""

    device_of: dict[str, str] = field(default_factory=dict)  # entity -> device id
    power_sensors: set[str] = field(default_factory=set)
    source_of: dict[str, str] = field(default_factory=dict)  # helper output -> its only source
    names: dict[str, str] = field(default_factory=dict)  # entity -> its current name
    device_names: dict[str, str] = field(default_factory=dict)  # device id -> name

    def power_of(self, energy: Any) -> str | None:
        """The power sensor an energy counter is built on or sits next to – only if unambiguous."""
        if not isinstance(energy, str) or not energy:
            return None
        chain = [energy]
        while len(chain) <= ENERGY_MAX_CHAIN and (src := self.source_of.get(chain[-1])) and src not in chain:
            chain.append(src)
        for entity in chain:
            if entity in self.power_sensors:
                return entity
        for entity in chain:
            if device := self.device_of.get(entity):
                power = [e for e, d in self.device_of.items() if d == device and e in self.power_sensors]
                # a device with several power sensors (channels, phases, PV + grid) is ambiguous
                if len(power) == 1:
                    return power[0]
        return None

    def device_name(self, entity: str | None) -> str | None:
        device = self.device_of.get(entity or "")
        return self.device_names.get(device) if device else None


def _text(value: Any) -> str | None:
    return value.strip() if isinstance(value, str) and value.strip() else None


def _power_config(item: dict[str, Any]) -> dict[str, Any] | None:
    """A source's own power sensors: {"rate", "inverted"} (one signed) or {"from", "to"} (two)."""
    cfg = item.get("power_config") if isinstance(item.get("power_config"), dict) else {}
    if (rate_from := _text(cfg.get("stat_rate_from"))) and (rate_to := _text(cfg.get("stat_rate_to"))):
        return {"from": rate_from, "to": rate_to}
    if rate := _text(cfg.get("stat_rate_inverted")):
        return {"rate": rate, "inverted": True}
    if rate := _text(cfg.get("stat_rate")) or _text(item.get("stat_rate")):
        return {"rate": rate, "inverted": False}
    return None


def _grids(sources: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Grid sources in the current format (one entry with import and export)."""
    out = []
    for src in sources:
        if src.get("type") != "grid":
            continue
        if "flow_from" not in src and "flow_to" not in src:
            out.append(src)
            continue
        # older format: lists of import and export counters (tariffs), power separately
        flow_from = [f for f in src.get("flow_from") or [] if isinstance(f, dict)][:1] or [{}]
        flow_to = [f for f in src.get("flow_to") or [] if isinstance(f, dict)][:1] or [{}]
        power = [p for p in src.get("power") or [] if isinstance(p, dict)][:1] or [{}]
        out.append(
            {
                "stat_energy_from": flow_from[0].get("stat_energy_from"),
                "entity_energy_price": flow_from[0].get("entity_energy_price"),
                "stat_energy_to": flow_to[0].get("stat_energy_to"),
                "entity_energy_price_export": flow_to[0].get("entity_energy_price"),
                "number_energy_price_export": flow_to[0].get("number_energy_price"),
                **{k: power[0][k] for k in ("stat_rate", "power_config") if k in power[0]},
            }
        )
    return out


def has_energy_config(prefs: dict[str, Any] | None) -> bool:
    """Whether the energy dashboard has anything about electricity (not only gas or water)."""
    prefs = prefs or {}
    electric = ("grid", "solar", "battery", "home")
    sources = [s for s in prefs.get("energy_sources") or [] if isinstance(s, dict) and s.get("type") in electric]
    return bool(sources or prefs.get("device_consumption"))


def options_from_energy(prefs: dict[str, Any] | None, look: EnergyLookup) -> tuple[dict[str, Any], list[str]]:
    """Raw options and the topics (battery, solar, ...) taken from the energy dashboard.

    The energy dashboard counts energy (kWh), Wattrio shows power (W). The power
    sensors it knows (newer Home Assistant) are taken as they are; otherwise the
    power sensor behind each counter (helper chain, or the only one of its device).
    """
    prefs = prefs or {}
    sources = [s for s in prefs.get("energy_sources") or [] if isinstance(s, dict)]
    opts: dict[str, Any] = {}
    topics: set[str] = set()
    used: set[str] = set()

    # -- grid: Home Assistant counts import as positive, like Wattrio --------------------
    for grid in _grids(sources)[:1]:
        power = _power_config(grid)
        if power is None:
            imp = look.power_of(grid.get("stat_energy_from"))
            exp = look.power_of(grid.get("stat_energy_to"))
            if imp and exp and imp != exp:
                power = {"from": imp, "to": exp}
            elif imp:  # one sensor for both directions (or only the import known)
                power = {"rate": imp, "inverted": False}
        if power and "from" in power:
            opts.update(grid_mode="split", grid_import_power=power["from"], grid_export_power=power["to"])
            used.update((power["from"], power["to"]))
        elif power:
            opts.update(grid_mode="combined", grid_power=power["rate"], grid_invert=power["inverted"])
            used.add(power["rate"])
        if price := _text(grid.get("entity_energy_price")):
            opts["grid_price"] = price
            topics.add("tariff")
        if feed_in := _text(grid.get("entity_energy_price_export")):
            opts["grid_export_price"] = feed_in
        elif isinstance(fixed := grid.get("number_energy_price_export"), (int, float)) and fixed > 0:
            opts["grid_export_price_fixed"] = round(fixed * 100, 2)  # EUR/kWh -> ct/kWh

    # -- PV: every solar entry is a string -------------------------------------------
    strings: list[str] = []
    for src in sources:
        if src.get("type") == "solar":
            power = _power_config(src)
            entity = power["rate"] if power and "rate" in power else look.power_of(src.get("stat_energy_from"))
            if entity and entity not in strings and entity not in used:
                strings.append(entity)
    if strings:
        opts["solar_strings"] = strings[:ENERGY_MAX_STRINGS]
        used.update(strings)
        topics.add("solar")

    # -- batteries: Home Assistant counts discharging as positive, Wattrio charging ------
    batteries: list[dict[str, Any]] = []
    for src in sources:
        if src.get("type") != "battery" or len(batteries) >= MAX_BATTERIES:
            continue
        power = _power_config(src)
        bat: dict[str, Any] = {}
        if power and "from" in power:
            bat.update(mode="split", discharge_power=power["from"], charge_power=power["to"])
        elif power:
            bat.update(mode="combined", power=power["rate"], invert=not power["inverted"])
        else:
            out = look.power_of(src.get("stat_energy_from"))
            into = look.power_of(src.get("stat_energy_to"))
            if out and into and out != into:
                bat.update(mode="split", discharge_power=out, charge_power=into)
            elif out or into:
                # a sensor next to the counters: its sign is unknown, as with the detection
                bat.update(mode="combined", power=out or into)
        if soc := _text(src.get("stat_soc")):
            bat["soc"] = soc
        if not bat:
            continue
        if isinstance(capacity := src.get("capacity"), (int, float)) and capacity > 0:
            bat["capacity_kwh"] = capacity
        first = bat.get("power") or bat.get("charge_power") or bat.get("soc")
        if name := _text(src.get("name")) or look.device_name(first):
            bat["name"] = name
        used.update(bat[k] for k in ("power", "charge_power", "discharge_power") if k in bat)
        batteries.append(bat)
    if batteries:
        opts["batteries"] = batteries
        topics.add("battery")

    # -- measured house consumption ------------------------------------------------
    for src in sources:
        if src.get("type") == "home" and (rate := _text(src.get("stat_rate"))):
            opts["home_power"] = rate
            used.add(rate)
            break

    # -- single devices: loads (base load or shiftable), a wallbox ---------------------
    items = [d for d in prefs.get("device_consumption") or [] if isinstance(d, dict) and _text(d.get("stat_consumption"))]
    power_of_stat: dict[str, str] = {}
    for d in items:
        if entity := _text(d.get("stat_rate")) or look.power_of(d["stat_consumption"]):
            power_of_stat[d["stat_consumption"]] = entity
    fixed_loads: list[str] = []
    flexible_loads: list[str] = []
    names: dict[str, str] = {}
    for d in items:
        entity = power_of_stat.get(d["stat_consumption"])
        if not entity or entity in used:
            continue
        used.add(entity)
        name = _text(d.get("name"))
        text = f"{entity} {name or ''} {look.names.get(entity, '')}".lower().replace("_", " ")
        if "wallbox_power" not in opts and not d.get("included_in_stat") and re.search(KW_WALLBOX, text):
            opts["wallbox_power"] = entity
            if name:
                opts["wallbox_name"] = name
            topics.add("wallbox")
            continue
        (flexible_loads if re.search(KW_FLEXIBLE, text) else fixed_loads).append(entity)
        if name:
            names[entity] = name
    loads = {*fixed_loads, *flexible_loads}
    # "measured by" in the energy dashboard: Wattrio must not count it twice. Wattrio
    # knows one level only, so a load goes into its topmost measured ancestor.
    parent_stat = {
        d["stat_consumption"]: d["included_in_stat"] for d in items if _text(d.get("included_in_stat"))
    }
    parents: dict[str, str] = {}
    for d in items:
        child = power_of_stat.get(d["stat_consumption"])
        if child not in loads:
            continue
        stat, seen, top = d["stat_consumption"], set(), None
        while (stat := parent_stat.get(stat)) and stat not in seen:
            seen.add(stat)
            if (parent := power_of_stat.get(stat)) in loads and parent != child:
                top = parent
        if top:
            parents[child] = top
    if fixed_loads:
        opts["fixed_loads"] = fixed_loads
    if flexible_loads:
        opts["flexible_loads"] = flexible_loads
    if names:
        opts["load_names"] = names
    if parents:
        opts["load_parents"] = parents
    return opts, [t for t in ENERGY_TOPICS if t in topics]
