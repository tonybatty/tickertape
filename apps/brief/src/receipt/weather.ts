import type { DateKey, Place, WeatherDay } from "./types.js";
import { WORDS } from "./words.js";

// Open-Meteo's daily forecast for one place and one day, read strictly, printed in words.

export const WEATHER_ENDPOINT = "https://api.open-meteo.com/v1/forecast";

export function weatherUrl(place: Place, date: DateKey): string {
  const query = new URLSearchParams({
    latitude: place.lat.toFixed(2),
    longitude: place.lon.toFixed(2),
    daily: "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max",
    timezone: place.timeZone,
    start_date: date,
    end_date: date,
  });
  return `${WEATHER_ENDPOINT}?${query.toString()}`;
}

const WMO: Record<number, string> = {
  0: "Clear sky",
  1: "Mainly clear",
  2: "Partly cloudy",
  3: "Overcast",
  45: "Fog",
  48: "Freezing fog",
  51: "Light drizzle",
  53: "Drizzle",
  55: "Heavy drizzle",
  56: "Light freezing drizzle",
  57: "Freezing drizzle",
  61: "Light rain",
  63: "Rain",
  65: "Heavy rain",
  66: "Light freezing rain",
  67: "Freezing rain",
  71: "Light snow",
  73: "Snow",
  75: "Heavy snow",
  77: "Snow grains",
  80: "Light showers",
  81: "Showers",
  82: "Heavy showers",
  85: "Light snow showers",
  86: "Snow showers",
  95: "Thunderstorms",
  96: "Thunderstorms with light hail",
  99: "Thunderstorms with hail",
};

export const WMO_CODES: readonly number[] = Object.keys(WMO).map(Number);

export function weatherWords(code: number): string {
  return WMO[code] ?? WORDS.conditionsUnknown;
}

function first(daily: Record<string, unknown>, key: string): number | null {
  const list = daily[key];
  if (!Array.isArray(list) || list.length < 1) return null;
  const v = list[0];
  return typeof v === "number" && Number.isFinite(v) ? v : null;
}

export function parseWeather(json: unknown, date: DateKey): { ok: true; day: WeatherDay } | { ok: false } {
  try {
    if (typeof json !== "object" || json === null) return { ok: false };
    const daily = (json as Record<string, unknown>)["daily"];
    if (typeof daily !== "object" || daily === null) return { ok: false };
    const d = daily as Record<string, unknown>;
    const time = d["time"];
    if (!Array.isArray(time) || time[0] !== date) return { ok: false };
    const code = first(d, "weather_code");
    const highC = first(d, "temperature_2m_max");
    const lowC = first(d, "temperature_2m_min");
    const rainPercent = first(d, "precipitation_probability_max");
    const windKmh = first(d, "wind_speed_10m_max");
    if (code === null || highC === null || lowC === null || rainPercent === null || windKmh === null) return { ok: false };
    if (!Number.isInteger(code) || rainPercent < 0 || rainPercent > 100 || windKmh < 0) return { ok: false };
    return { ok: true, day: { code, highC, lowC, rainPercent, windKmh } };
  } catch {
    return { ok: false };
  }
}

/** A whole number, with -0 written as 0. */
const whole = (n: number): string => String(Math.round(n) === 0 ? 0 : Math.round(n));

/** The lines under the section bar. `age` is the age line, or null for data from this press. */
export function weatherLines(day: WeatherDay, age: string | null): string[] {
  return [
    `${weatherWords(day.code)}. Forecast.`,
    `High ${whole(day.highC)} C, low ${whole(day.lowC)} C.`,
    `Chance of rain ${whole(day.rainPercent)} percent. Wind up to ${whole(day.windKmh)} km/h.`,
    ...(age === null ? [] : [`Weather as it was ${age} ago.`]),
    WORDS.weatherCredit,
  ];
}

export const weatherHeading = (place: Place): string => `Weather in ${place.name}`;
