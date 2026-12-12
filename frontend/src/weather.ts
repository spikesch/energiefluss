// Copyright (C) 2026 spikesch
// SPDX-License-Identifier: GPL-3.0-or-later
// Additional terms (GPL-3.0 section 7 b): see ADDITIONAL-TERMS.md
// The weather beside the solar panel: which Home Assistant weather entity to
// show and which little scene fits its condition. Home Assistant knows where
// the house is; its weather integration (Met.no "weather.forecast_home" by
// default) already uses that place, so the card needs no location of its own.

/** The figure the scene is built around (a glass picture if there is one, see weather-asset.ts). */
export type WeatherBody =
  | "sun"
  | "moon"
  | "sunCloud"
  | "moonCloud"
  | "cloud"
  | "rainCloud"
  | "stormCloud"
  | "fog"
  | "windCloud" // a cloud blowing
  | "iceCloud"; // a frozen cloud with icicles
/** What falls out of the cloud. */
export type WeatherFall = "rain" | "pour" | "snow" | "sleet" | "hail";

export interface WeatherScene {
  body: WeatherBody;
  fall?: WeatherFall;
  flash?: boolean; // lightning
  wind?: boolean; // gusts blowing past
  stars?: boolean; // twinkling stars around the moon
  night?: boolean; // a cloud at night: its night picture ("<body>Night", moon behind) if there is one
}

/** German names of Home Assistant's weather conditions (tooltip). */
export const WEATHER_NAMES: Record<string, string> = {
  "clear-night": "Klare Nacht",
  cloudy: "Bewölkt",
  exceptional: "Außergewöhnliches Wetter",
  fog: "Nebel",
  hail: "Hagel",
  lightning: "Gewitter",
  "lightning-rainy": "Gewitter mit Regen",
  partlycloudy: "Teils bewölkt",
  pouring: "Starkregen",
  rainy: "Regen",
  snowy: "Schnee",
  "snowy-rainy": "Schneeregen",
  sunny: "Sonnig",
  windy: "Windig",
  "windy-variant": "Windig und bewölkt",
};

/**
 * The weather entity to show: the configured one, else Home Assistant's
 * default home forecast, else the first weather entity there is. `false`
 * in the config switches the weather off.
 */
export function pickWeatherEntity(configured: string | false | undefined, states: Record<string, unknown>): string | null {
  if (configured === false) return null;
  if (configured) return configured in states ? configured : null;
  for (const id of ["weather.forecast_home", "weather.home"]) if (id in states) return id;
  return Object.keys(states).find((id) => id.startsWith("weather.")) ?? null;
}

/** The scene for a condition; `night` swaps the sun for the moon and gives the
 *  clouds their night look. null: nothing to show. */
export function sceneFor(condition: string | undefined, night: boolean): WeatherScene | null {
  const scene = daySceneFor(condition, night);
  if (scene && night && !SKY.has(scene.body)) scene.night = true;
  return scene;
}

/** Figures that already are the night sky (or the day sky) themselves. */
const SKY = new Set<WeatherBody>(["sun", "moon", "sunCloud", "moonCloud"]);

function daySceneFor(condition: string | undefined, night: boolean): WeatherScene | null {
  switch (condition) {
    case "sunny":
      return night ? { body: "moon", stars: true } : { body: "sun" };
    case "clear-night":
      return { body: "moon", stars: true };
    case "partlycloudy":
      return { body: night ? "moonCloud" : "sunCloud" };
    case "cloudy":
    case "exceptional":
      return { body: "cloud" };
    case "fog":
      return { body: "fog" };
    case "rainy":
      return { body: "rainCloud", fall: "rain" };
    case "pouring":
      return { body: "rainCloud", fall: "pour" };
    case "snowy":
      return { body: "cloud", fall: "snow" };
    case "snowy-rainy":
      return { body: "rainCloud", fall: "sleet" };
    case "hail":
      return { body: "iceCloud", fall: "hail" };
    case "lightning":
      return { body: "stormCloud", flash: true };
    case "lightning-rainy":
      return { body: "stormCloud", fall: "rain", flash: true };
    case "windy":
    case "windy-variant":
      return { body: "windCloud", wind: true };
    default:
      return null; // unknown, unavailable
  }
}
