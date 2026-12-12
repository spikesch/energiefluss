// Copyright (C) 2026 spikesch
// SPDX-License-Identifier: GPL-3.0-or-later
// Additional terms (GPL-3.0 section 7 b): see ADDITIONAL-TERMS.md
import { describe, expect, it } from "vitest";
import { pickWeatherEntity, sceneFor, WEATHER_NAMES } from "./weather";

describe("pickWeatherEntity", () => {
  const states = { "sensor.x": {}, "weather.zuhause": {}, "weather.forecast_home": {} };
  it("prefers Home Assistant's home forecast", () => {
    expect(pickWeatherEntity(undefined, states)).toBe("weather.forecast_home");
  });
  it("else takes the first weather entity", () => {
    expect(pickWeatherEntity(undefined, { "sensor.x": {}, "weather.zuhause": {} })).toBe("weather.zuhause");
  });
  it("uses the configured one, if it exists", () => {
    expect(pickWeatherEntity("weather.zuhause", states)).toBe("weather.zuhause");
    expect(pickWeatherEntity("weather.weg", states)).toBeNull();
  });
  it("is off with false or without any weather entity", () => {
    expect(pickWeatherEntity(false, states)).toBeNull();
    expect(pickWeatherEntity(undefined, { "sensor.x": {} })).toBeNull();
  });
});

describe("sceneFor", () => {
  it("has a scene and a name for every Home Assistant condition", () => {
    for (const c of Object.keys(WEATHER_NAMES)) expect(sceneFor(c, false)).not.toBeNull();
  });
  it("shows the moon at night", () => {
    expect(sceneFor("sunny", true)?.body).toBe("moon");
    expect(sceneFor("partlycloudy", true)?.body).toBe("moonCloud");
    expect(sceneFor("cloudy", true)).toEqual({ body: "cloud", night: true }); // its night picture
    expect(sceneFor("partlycloudy", false)?.body).toBe("sunCloud");
    expect(sceneFor("sunny", true)?.night).toBeUndefined(); // the moon is the night already
  });
  it("gives the clouds their night look at night", () => {
    expect(sceneFor("rainy", true)).toEqual({ body: "rainCloud", fall: "rain", night: true });
    expect(sceneFor("fog", true)?.night).toBe(true);
    expect(sceneFor("cloudy", false)?.night).toBeUndefined();
  });
  it("lets it rain, snow and flash", () => {
    expect(sceneFor("pouring", false)).toEqual({ body: "rainCloud", fall: "pour" });
    expect(sceneFor("snowy", false)?.fall).toBe("snow");
    expect(sceneFor("lightning-rainy", false)).toEqual({ body: "stormCloud", fall: "rain", flash: true });
  });
  it("shows nothing while the entity is unavailable", () => {
    expect(sceneFor("unavailable", false)).toBeNull();
    expect(sceneFor(undefined, false)).toBeNull();
  });
});
