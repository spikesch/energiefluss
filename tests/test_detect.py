# Copyright (C) 2026 spikesch
# SPDX-License-Identifier: GPL-3.0-or-later
# Additional terms (GPL-3.0 section 7 b): see ADDITIONAL-TERMS.md

"""Sensor suggestions for common setups."""

from __future__ import annotations

import importlib.util
import sys
from pathlib import Path

_path = Path(__file__).parents[1] / "custom_components" / "energiefluss" / "detect.py"
_spec = importlib.util.spec_from_file_location("ef_detect", _path)
detect = importlib.util.module_from_spec(_spec)
sys.modules["ef_detect"] = detect
_spec.loader.exec_module(detect)  # type: ignore[union-attr]
S = detect.SensorInfo


def test_tibber_pulse_with_price_and_daily_values():
    sensors = [
        S("sensor.power_home", "Power", "tibber", "d1", "Tibber Pulse Home", "W", "power"),
        S("sensor.power_production_home", "Power production", "tibber", "d1", "Tibber Pulse Home", "W", "power"),
        S("sensor.electricity_price_home", "Electricity price", "tibber", "d2", "Home", "EUR/kWh"),
        S("sensor.accumulated_consumption_home", "Accumulated consumption", "tibber", "d1", "Tibber Pulse Home", "kWh", "energy"),
        S("sensor.accumulated_production_home", "Accumulated production", "tibber", "d1", "Tibber Pulse Home", "kWh", "energy"),
        S("sensor.phone_battery_level", "Battery level", "mobile_app", "p", "Phone", "%", "battery"),
    ]
    out = detect.suggest(sensors)
    assert out["grid"]["value"] == {
        "grid_mode": "split",
        "grid_import_power": "sensor.power_home",
        "grid_export_power": "sensor.power_production_home",
    }
    assert out["grid"]["source"] == "Tibber"
    assert out["grid_price"]["value"] == "sensor.electricity_price_home"
    assert out["grid_import_today"]["value"] == "sensor.accumulated_consumption_home"
    assert out["grid_export_today"]["value"] == "sensor.accumulated_production_home"
    assert "batteries" not in out  # the phone battery is ignored


def _sim() -> list:
    def p(eid, name, unit="W"):
        return S(eid, name, "template", None, None, unit, "power")

    return [
        p("sensor.pv_westnord", "PV Westnord"),
        p("sensor.pv_ost", "PV Ost"),
        p("sensor.senec_leistung", "Senec Leistung"),
        S("sensor.senec_soc", "Senec SoC", "template", None, None, "%", "battery"),
        p("sensor.speicher_3_leistung_kw_laden_negativ", "Speicher 3 Leistung (kW, Laden negativ)", "kW"),
        S("sensor.speicher_3_soc", "Speicher 3 SoC", "template", None, None, "%", "battery"),
        p("sensor.speicher_4_laden", "Speicher 4 Laden"),
        p("sensor.speicher_4_entladen", "Speicher 4 Entladen"),
        S("sensor.speicher_4_soc", "Speicher 4 SoC", "template", None, None, "%", "battery"),
        p("sensor.netz_leistung", "Netz Leistung"),
        p("sensor.tibber_bezug", "Tibber Bezug"),
        p("sensor.tibber_einspeisung", "Tibber Einspeisung"),
        S("sensor.strompreis", "Strompreis", "template", None, None, "EUR/kWh", "monetary"),
        S("sensor.einspeisung_heute", "Einspeisung heute", "template", None, None, "kWh", "energy"),
        S("sensor.netzbezug_heute", "Netzbezug heute", "template", None, None, "kWh", "energy"),
        S("sensor.pv_prognose_rest", "PV Prognose Rest", "template", None, None, "kWh", "energy"),
        S("sensor.pv_heute", "PV heute", "template", None, None, "kWh", "energy"),
        p("sensor.haus_leistung_gemessen", "Haus Leistung gemessen"),
        p("sensor.kuhlschrank", "Kühlschrank"),
        p("sensor.waschmaschine", "Waschmaschine"),
        p("sensor.hyper_2000_bat_in_out", "Hyper 2000 Batterieleistung"),
        S("sensor.energiefluss_pv_leistung", "PV-Leistung", "energiefluss", "x", "Energiefluss", "W", "power"),
    ]


def test_generic_names():
    out = detect.suggest(_sim())
    assert out["solar_strings"]["value"] == ["sensor.pv_westnord", "sensor.pv_ost"]
    assert out["solar_today"]["value"] == "sensor.pv_heute"
    assert out["solar_forecast_remaining"]["value"] == "sensor.pv_prognose_rest"
    assert out["grid"]["value"]["grid_mode"] == "split"
    assert out["grid"]["value"]["grid_import_power"] == "sensor.tibber_bezug"
    assert out["grid"]["value"]["grid_export_power"] == "sensor.tibber_einspeisung"
    assert out["grid_price"]["value"] == "sensor.strompreis"
    assert out["grid_import_today"]["value"] == "sensor.netzbezug_heute"
    assert out["grid_export_today"]["value"] == "sensor.einspeisung_heute"
    assert out["home_power"]["value"] == "sensor.haus_leistung_gemessen"

    bats = {b["value"]["name"]: b["value"] for b in out["batteries"]}
    assert bats["Senec"] == {"name": "Senec", "mode": "combined", "power": "sensor.senec_leistung", "soc": "sensor.senec_soc"}
    assert bats["Speicher 3"]["mode"] == "combined"
    assert bats["Speicher 3"]["soc"] == "sensor.speicher_3_soc"
    assert bats["Speicher 4"] == {
        "name": "Speicher 4",
        "mode": "split",
        "charge_power": "sensor.speicher_4_laden",
        "discharge_power": "sensor.speicher_4_entladen",
        "soc": "sensor.speicher_4_soc",
    }
    # a lone power value without state of charge is no battery suggestion (helpers, managers)
    assert "Hyper 2000 Batterie" not in bats

    loads = [l["entity"] for l in out["loads"]]
    assert loads == ["sensor.kuhlschrank", "sensor.waschmaschine"]
    assert all("energiefluss" not in e for e in loads)


def test_wallbox_and_car():
    sensors = [
        S("sensor.go_echarger_123_nrg", "go-eCharger Leistung", "goecharger", "w1", "go-eCharger", "W", "power"),
        S("sensor.tesla_battery_level", "Model Y Battery level", "tesla_fleet", "c1", "Model Y", "%", "battery"),
        S("sensor.senec_leistung", "Senec Leistung", "template", None, None, "W", "power"),
        S("sensor.senec_soc", "Senec SoC", "template", None, None, "%", "battery"),
    ]
    out = detect.suggest(sensors)
    assert out["wallbox_power"]["value"] == "sensor.go_echarger_123_nrg"
    assert out["wallbox_soc"]["value"] == "sensor.tesla_battery_level"
    assert [b["value"]["name"] for b in out["batteries"]] == ["Senec"]  # the car is no house battery
    assert out["loads"] == []


def test_options_from_suggestions_and_summary():
    sensors = [
        S("sensor.pv1", "PV String 1", "template", None, None, "W", "power"),
        S("sensor.grid", "Netz Leistung", "template", None, None, "W", "power"),
        S("sensor.akku", "Batterie Leistung", "template", None, None, "W", "power"),
        S("sensor.akku_soc", "Batterie Ladestand", "template", None, None, "%", "battery"),
        S("sensor.fridge", "Kühlschrank", "shelly", "d2", "Plug", "W", "power"),
    ]
    sg = detect.suggest(sensors)
    opts = detect.options_from_suggestions(sg)
    assert "sensor.pv1" in opts["solar_strings"]
    assert opts["batteries"] and "loads" not in opts
    found = detect.choices(sg, lambda e: e.upper())
    assert any("SENSOR.PV1" in c["label"] for c in found)
    picked = detect.options_from_choices(found, [c["key"] for c in found if c["default"]])
    assert picked["solar_strings"] == opts["solar_strings"] and picked["batteries"] == opts["batteries"]
    assert detect.options_from_choices(found, []) == {}
    assert detect.choices({}, str) == []


def _crowded():
    """A big real-world install: several integrations see the same devices, many helpers."""

    def d(eid, name, dev, devname, unit="W", dc="power", state="1"):
        return S(eid, name, "x", dev, devname, unit, dc, state)

    def h(eid, name, unit="W", dc="power", state="1"):
        return S(eid, name, "template", None, None, unit, dc, state)

    return [
        d("sensor.power_1", "Inverter 7.1 Leistung", "inv", "Inverter 7.1", state="214"),
        d("sensor.max_active_power_1", "Inverter 7.1 Max. Wirkleistung", "inv", "Inverter 7.1", state="9"),
        d("sensor.power_1_0", "String 7.1.0 Leistung", "str", "String 7.1.0", state="214"),
        d("sensor.dpu_solar_1_in_power", "DELTA Pro Ultra Solar (1) In Power", "eco", "DELTA Pro Ultra", state="0"),
        d("sensor.dpu_solar_2_in_power", "DELTA Pro Ultra Solar (2) In Power", "eco", "DELTA Pro Ultra", state="0"),
        d("sensor.dpu_solar_in_power", "DELTA Pro Ultra Solar In Power", "eco", "DELTA Pro Ultra", state="unavailable"),
        d("sensor.dach_netzleistung", "solaredge Netzleistung", "se", "Dach", state="unavailable"),
        d("sensor.dach_verbraucher", "solaredge Verbraucherleistung", "se", "Dach", state="12"),
        d("sensor.dpu_battery_power", "DELTA Pro Ultra Battery Power", "eco", "DELTA Pro Ultra", state="185"),
        d("sensor.dpu_soc", "DELTA Pro Ultra Battery level SOC", "eco", "DELTA Pro Ultra", "%", "battery", "42"),
        d("sensor.hyper_charge", "Hyper 2000 Batterieladeleistung", "hy", "Hyper 2000", state="0"),
        d("sensor.hyper_discharge", "Hyper 2000 Batterieentladeleistung", "hy", "Hyper 2000", state="490"),
        d("sensor.hyper_soc", "Hyper 2000 Batterieladezustand (SoC)", "hy", "Hyper 2000", "%", "battery", "20"),
        d("sensor.senec_web_power", "SENEC WebAPI Battery Power", "sw", "SENEC WebAPI", state="11"),
        d("sensor.senec_web_soc", "Akku-Füllstand in Prozent", "sw", "SENEC WebAPI", "%", "battery", "70"),
        d("sensor.senec_pv", "Aktuell erzeugter PV-Strom", "sm", "SENEC Main-Unit", state="96"),
        d("sensor.senec_charge", "Akku Ladeleistung", "sm", "SENEC Main-Unit", state="0"),
        d("sensor.senec_discharge", "Akku Entladeleistung", "sm", "SENEC Main-Unit", state="0"),
        d("sensor.senec_soc", "Akku-Füllstand in Prozent", "sm", "SENEC Main-Unit", "%", "battery", "70"),
        d("sensor.zm_power", "Zendure Manager Leistung", "zm", "Zendure Manager", state="489"),
        d("sensor.sbm_surplus", "Smart Battery Manager Solar-Überschuss", "sbm", "Smart Battery Manager", state="0"),
        d("sensor.sbm_soc", "Smart Battery Manager Gesamt-SOC", "sbm", "Smart Battery Manager", "%", "battery", "43"),
        h("sensor.senec_standby_w", "Senec Standby-Verbrauch", state="5"),
        h("sensor.batterie_eingang_gesamt", "Batterie Eingang Gesamt", state="0"),
        h("sensor.pv_zu_akku_heute", "Energie heute – PV zu Akku", "kWh", "energy", "0.2"),
    ]


def test_crowded_install_stays_sensible():
    out = detect.suggest(_crowded())
    # strings instead of their inverter total; no grid, consumption, limits or dead sensors
    assert out["solar_strings"]["value"] == [
        "sensor.power_1_0",
        "sensor.dpu_solar_1_in_power",
        "sensor.dpu_solar_2_in_power",
    ]
    assert "solar_today" not in out  # "PV zu Akku" is no PV yield
    bats = out["batteries"]
    names = [b["value"]["name"] for b in bats]
    assert names == ["DELTA Pro Ultra", "Hyper 2000", "SENEC WebAPI", "SENEC Main-Unit"]
    assert bats[1]["value"]["mode"] == "split"
    assert "sensor.senec_pv" not in str(bats)  # PV power of a battery device
    # second view of the same Senec (same state of charge) is marked, not applied
    assert bats[3].get("duplicate") and not bats[2].get("duplicate")
    opts = detect.options_from_suggestions(out)
    assert [b["name"] for b in opts["batteries"]] == ["DELTA Pro Ultra", "Hyper 2000", "SENEC WebAPI"]


def test_crowded_choices_tick_no_duplicates():
    found = detect.choices(detect.suggest(_crowded()), str)
    bats = [c for c in found if c["key"].startswith("battery_")]
    assert [c["default"] for c in bats] == [True, True, True, False]
    assert "vermutlich" in bats[3]["label"]


# -- energy dashboard -----------------------------------------------------------------------
L = detect.EnergyLookup


def test_energy_dashboard_with_power_sensors():
    prefs = {
        "energy_sources": [
            {
                "type": "grid",
                "stat_energy_from": "sensor.grid_in_kwh",
                "stat_energy_to": "sensor.grid_out_kwh",
                "entity_energy_price": "sensor.tibber_price",
                "number_energy_price_export": 0.082,
                "power_config": {"stat_rate_inverted": "sensor.grid_w"},
                "cost_adjustment_day": 0,
            },
            {"type": "solar", "stat_energy_from": "sensor.pv1_kwh", "stat_rate": "sensor.pv1_w"},
            {"type": "solar", "stat_energy_from": "sensor.pv2_kwh", "stat_rate": "sensor.pv2_w"},
            {
                "type": "battery",
                "stat_energy_from": "sensor.bat_out_kwh",
                "stat_energy_to": "sensor.bat_in_kwh",
                "stat_rate": "sensor.bat_w",
                "stat_soc": "sensor.bat_soc",
                "capacity": 10.0,
                "name": "Keller",
            },
            {
                "type": "battery",
                "stat_energy_from": "sensor.z_out_kwh",
                "stat_energy_to": "sensor.z_in_kwh",
                "power_config": {"stat_rate_from": "sensor.z_out_w", "stat_rate_to": "sensor.z_in_w"},
            },
            {"type": "home", "stat_energy_to": "sensor.home_kwh", "stat_rate": "sensor.home_w"},
            {"type": "gas", "stat_energy_from": "sensor.gas"},
        ],
        "device_consumption": [
            {"stat_consumption": "sensor.kitchen_kwh", "stat_rate": "sensor.kitchen_w", "name": "Küche"},
            {"stat_consumption": "sensor.kettle_kwh", "stat_rate": "sensor.kettle_w", "included_in_stat": "sensor.kitchen_kwh"},
            {"stat_consumption": "sensor.wm_kwh", "stat_rate": "sensor.waschmaschine_w"},
            {"stat_consumption": "sensor.wb_kwh", "stat_rate": "sensor.easee_w", "name": "Garage"},
            {"stat_consumption": "sensor.unknown_kwh"},  # no power sensor to be found
        ],
    }
    opts, topics = detect.options_from_energy(prefs, L())
    assert opts["grid_mode"] == "combined"
    assert opts["grid_power"] == "sensor.grid_w"
    assert opts["grid_invert"] is True
    assert opts["grid_price"] == "sensor.tibber_price"
    assert opts["grid_export_price_fixed"] == 8.2
    assert opts["solar_strings"] == ["sensor.pv1_w", "sensor.pv2_w"]
    # Home Assistant: discharging positive -> Wattrio inverts it
    assert opts["batteries"] == [
        {"mode": "combined", "power": "sensor.bat_w", "invert": True, "soc": "sensor.bat_soc", "capacity_kwh": 10.0, "name": "Keller"},
        {"mode": "split", "discharge_power": "sensor.z_out_w", "charge_power": "sensor.z_in_w"},
    ]
    assert opts["home_power"] == "sensor.home_w"
    assert opts["wallbox_power"] == "sensor.easee_w"
    assert opts["wallbox_name"] == "Garage"
    assert opts["fixed_loads"] == ["sensor.kitchen_w", "sensor.kettle_w"]
    assert opts["flexible_loads"] == ["sensor.waschmaschine_w"]
    assert opts["load_names"] == {"sensor.kitchen_w": "Küche"}
    assert opts["load_parents"] == {"sensor.kettle_w": "sensor.kitchen_w"}
    assert topics == ["battery", "solar", "tariff", "wallbox"]


def test_energy_dashboard_counters_only_follow_helpers_and_devices():
    """Older setups: only kWh counters – the power sensor is found behind them."""
    prefs = {
        "energy_sources": [
            {
                "type": "grid",
                "flow_from": [{"stat_energy_from": "sensor.meter_in", "entity_energy_price": None}],
                "flow_to": [{"stat_energy_to": "sensor.meter_out", "entity_energy_price": "sensor.feed_in"}],
                "cost_adjustment_day": 0,
            },
            # Riemann sum + utility meter on a power sensor
            {"type": "solar", "stat_energy_from": "sensor.pv_daily"},
            # an inverter with several power sensors: ambiguous, left out
            {"type": "solar", "stat_energy_from": "sensor.inverter_total"},
        ],
        "device_consumption": [
            {"stat_consumption": "sensor.plug_energy", "name": "Kühlschrank"},
            {"stat_consumption": "sensor.sub_energy"},
            {"stat_consumption": "sensor.lamp_energy", "included_in_stat": "sensor.room_energy"},
            {"stat_consumption": "sensor.room_energy", "included_in_stat": "sensor.sub_energy"},
        ],
    }
    look = L(
        device_of={
            "sensor.meter_in": "meter",
            "sensor.meter_out": "meter",
            "sensor.meter_w": "meter",
            "sensor.inverter_total": "inv",
            "sensor.inverter_pv_w": "inv",
            "sensor.inverter_grid_w": "inv",
            "sensor.plug_energy": "plug",
            "sensor.plug_w": "plug",
        },
        power_sensors={
            "sensor.meter_w", "sensor.inverter_pv_w", "sensor.inverter_grid_w", "sensor.plug_w",
            "sensor.pv_w", "sensor.sub_w", "sensor.room_w", "sensor.lamp_w",
        },
        source_of={
            "sensor.pv_daily": "sensor.pv_kwh",
            "sensor.pv_kwh": "sensor.pv_w",
            "sensor.sub_energy": "sensor.sub_w",
            "sensor.room_energy": "sensor.room_w",
            "sensor.lamp_energy": "sensor.lamp_w",
        },
    )
    opts, topics = detect.options_from_energy(prefs, look)
    # both counters of one meter with one power sensor: one signed sensor
    assert opts["grid_mode"] == "combined"
    assert opts["grid_power"] == "sensor.meter_w"
    assert opts["grid_export_price"] == "sensor.feed_in"
    assert "grid_price" not in opts
    assert opts["solar_strings"] == ["sensor.pv_w"]
    assert opts["fixed_loads"] == ["sensor.plug_w", "sensor.sub_w", "sensor.lamp_w", "sensor.room_w"]
    assert opts["load_names"] == {"sensor.plug_w": "Kühlschrank"}
    # Wattrio knows one level: the lamp goes into the topmost load that measures it
    assert opts["load_parents"] == {"sensor.lamp_w": "sensor.sub_w", "sensor.room_w": "sensor.sub_w"}
    assert topics == ["solar"]


def test_energy_dashboard_empty():
    assert not detect.has_energy_config(None)
    assert not detect.has_energy_config({"energy_sources": [], "device_consumption": []})
    assert not detect.has_energy_config({"energy_sources": [{"type": "gas", "stat_energy_from": "sensor.gas"}]})
    assert detect.has_energy_config({"energy_sources": [{"type": "solar", "stat_energy_from": "sensor.pv"}]})
    assert detect.options_from_energy({"energy_sources": [], "device_consumption": []}, L()) == ({}, [])
