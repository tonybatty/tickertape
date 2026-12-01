import { keyFor, type StorageLike } from "./store.js";
import type { Dated, DateKey, NewsDay, Place, WeatherDay } from "./types.js";
import { newsUrl, parseNews, plainText } from "./news.js";
import { parseWeather, weatherUrl } from "./weather.js";

// Fetching with Last_Good_Data. A Fetcher is passed in, so tests use fakes and never the network.
// Nothing here throws: every failure gives saved data for the same day, or null.

export type Fetcher = (url: string, init: { signal: AbortSignal }) => Promise<{ ok: boolean; json(): Promise<unknown> }>;

export interface DataDeps {
  fetcher: Fetcher;
  nowMs: number;
  storage: StorageLike;
  timeoutMs?: number;
}

export const DEFAULT_TIMEOUT_MS = 8000;

/** Calls the Fetcher and reads the JSON, giving up after the timeout. Never throws. */
export async function fetchJson(url: string, deps: DataDeps): Promise<{ ok: true; json: unknown } | { ok: false }> {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<{ ok: false }>((resolve) => {
    timer = setTimeout(() => {
      controller.abort();
      resolve({ ok: false });
    }, deps.timeoutMs ?? DEFAULT_TIMEOUT_MS);
  });
  const attempt = (async (): Promise<{ ok: true; json: unknown } | { ok: false }> => {
    try {
      const response = await deps.fetcher(url, { signal: controller.signal });
      if (!response.ok) return { ok: false };
      return { ok: true, json: await response.json() };
    } catch {
      return { ok: false };
    }
  })();
  try {
    return await Promise.race([attempt, timeout]);
  } finally {
    clearTimeout(timer);
  }
}

function readSaved(storage: StorageLike, name: "weather" | "news"): Record<string, unknown> | null {
  try {
    const text = storage.getItem(keyFor(name));
    if (text === null) return null;
    const value: unknown = JSON.parse(text);
    return typeof value === "object" && value !== null ? (value as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

function save(storage: StorageLike, name: "weather" | "news", value: unknown): void {
  try {
    storage.setItem(keyFor(name), JSON.stringify(value));
  } catch {
    // A refused write loses only the saved copy. The paper still has this answer.
  }
}

const usableTime = (v: unknown, nowMs: number): v is number => typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= nowMs;

export async function loadWeather(place: Place, date: DateKey, deps: DataDeps): Promise<Dated<WeatherDay> | null> {
  const got = await fetchJson(weatherUrl(place, date), deps);
  if (got.ok) {
    const parsed = parseWeather(got.json, date);
    if (parsed.ok) {
      save(deps.storage, "weather", { date, placeId: place.id, lat: place.lat, lon: place.lon, fetchedAtMs: deps.nowMs, day: parsed.day });
      return { data: parsed.day, fetchedAtMs: deps.nowMs };
    }
  }
  const saved = readSaved(deps.storage, "weather");
  if (saved === null) return null;
  if (saved["date"] !== date || saved["placeId"] !== place.id || saved["lat"] !== place.lat || saved["lon"] !== place.lon) return null;
  if (!usableTime(saved["fetchedAtMs"], deps.nowMs)) return null;
  // The saved day is read back through the same strict parser.
  const day = saved["day"] as Record<string, unknown> | undefined;
  const again = parseWeather(
    {
      daily: {
        time: [date],
        weather_code: [day?.["code"]],
        temperature_2m_max: [day?.["highC"]],
        temperature_2m_min: [day?.["lowC"]],
        precipitation_probability_max: [day?.["rainPercent"]],
        wind_speed_10m_max: [day?.["windKmh"]],
      },
    },
    date,
  );
  return again.ok ? { data: again.day, fetchedAtMs: saved["fetchedAtMs"] } : null;
}

export async function loadNews(date: DateKey, deps: DataDeps): Promise<Dated<NewsDay> | null> {
  const got = await fetchJson(newsUrl(date), deps);
  if (got.ok) {
    const parsed = parseNews(got.json);
    if (parsed.ok) {
      save(deps.storage, "news", { date, fetchedAtMs: deps.nowMs, day: parsed.day });
      return { data: parsed.day, fetchedAtMs: deps.nowMs };
    }
  }
  const saved = readSaved(deps.storage, "news");
  if (saved === null || saved["date"] !== date || !usableTime(saved["fetchedAtMs"], deps.nowMs)) return null;
  const day = saved["day"] as Record<string, unknown> | undefined;
  const headlines = day?.["headlines"];
  if (!Array.isArray(headlines) || headlines.length === 0 || headlines.length > 3) return null;
  if (!headlines.every((h) => typeof h === "string" && h.length > 0 && plainText(h) === h)) return null;
  const otd = day?.["onThisDay"] as Record<string, unknown> | null | undefined;
  let onThisDay: NewsDay["onThisDay"] = null;
  if (otd !== null && otd !== undefined) {
    if (typeof otd["text"] !== "string" || otd["text"] === "" || typeof otd["year"] !== "number" || !Number.isInteger(otd["year"])) return null;
    onThisDay = { year: otd["year"], text: otd["text"] };
  }
  return { data: { headlines: headlines as string[], onThisDay }, fetchedAtMs: saved["fetchedAtMs"] };
}

/** `42 min` under an hour, then `3 h 10 min`. Never negative. */
export function formatAge(ageMs: number): string {
  const minutes = Math.max(0, Math.floor(ageMs / 60000));
  if (minutes < 60) return `${minutes} min`;
  return `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
}

/** The age text for a Dated value, or null when it was fetched at this press. */
export function ageOf(dated: Dated<unknown>, nowMs: number): string | null {
  const age = nowMs - dated.fetchedAtMs;
  // Under a minute old counts as fetched at this press, so no line says "0 min ago".
  return age >= 60000 ? formatAge(age) : null;
}
