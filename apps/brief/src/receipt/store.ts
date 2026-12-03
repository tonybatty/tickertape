import { settingsKey } from "../site.js";
import { CITIES, DEFAULT_PLACE, cityById } from "./cities.js";
import { CHOOSABLE, type ChoosableId, type Place } from "./types.js";
import { normaliseTodos } from "./todos.js";
import { WORDS } from "./words.js";

// Saved settings. Every value is checked on its own and falls back on its own. Nothing here throws.

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export type SettingName = "place" | "todos" | "note" | "haunt" | "partialCut" | "budget" | "weather" | "news" | "sections";

export const BUDGET_CHOICES = [30, 35, 45, 60, 90] as const;
export const DEFAULT_BUDGET_CM = 45;
export const MAX_NOTE_CHARS = 500;
export const EXAMPLE_TODOS: readonly string[] = [WORDS.exampleTodoOne, WORDS.exampleTodoTwo];

export interface Settings {
  place: Place;
  /** Null means no list was ever saved. */
  todos: string[] | null;
  note: string;
  /** Null means never chosen, so the release default applies. */
  haunt: boolean | null;
  partialCut: boolean;
  budgetCm: number;
  /** Every Section has a value. All on unless the visitor turned one off. */
  sections: Record<ChoosableId, boolean>;
}

export const SECTIONS_VERSION = 1;

/** What is saved: a version and the Sections turned off or on. */
export interface SavedSections {
  v: number;
  on: Partial<Record<ChoosableId, boolean>>;
}

/** Reads saved Sections of any version. Anything that is not `true` or `false` for a known Section is on. */
export function sectionsFrom(value: unknown): Record<ChoosableId, boolean> {
  const out = Object.fromEntries(CHOOSABLE.map((id) => [id, true])) as Record<ChoosableId, boolean>;
  if (typeof value !== "object" || value === null || Array.isArray(value)) return out;
  const v = value as Record<string, unknown>;
  // Version 1 holds `{ v: 1, on: {...} }`. Older or unversioned data may be the bare map.
  const map = typeof v["on"] === "object" && v["on"] !== null && !Array.isArray(v["on"]) ? (v["on"] as Record<string, unknown>) : v;
  for (const id of CHOOSABLE) if (typeof map[id] === "boolean") out[id] = map[id] as boolean;
  return out;
}

export const savedSections = (on: Record<ChoosableId, boolean>): SavedSections => ({ v: SECTIONS_VERSION, on });

export const keyFor = (name: SettingName): string => settingsKey("paper", name);

function read(storage: StorageLike, name: SettingName): unknown {
  try {
    const text = storage.getItem(keyFor(name));
    return text === null ? undefined : JSON.parse(text);
  } catch {
    return undefined;
  }
}

function validZone(zone: string): boolean {
  try {
    new Intl.DateTimeFormat("en-GB", { timeZone: zone });
    return true;
  } catch {
    return false;
  }
}

const isNum = (v: unknown, lo: number, hi: number): v is number => typeof v === "number" && Number.isFinite(v) && v >= lo && v <= hi;

export function placeFrom(value: unknown): Place {
  if (typeof value !== "object" || value === null) return DEFAULT_PLACE;
  const v = value as Record<string, unknown>;
  if (v["id"] === "device") {
    const name = v["name"];
    const zone = v["timeZone"];
    if (
      typeof name === "string" &&
      name.length > 0 &&
      name.length <= 30 &&
      typeof zone === "string" &&
      validZone(zone) &&
      isNum(v["lat"], -90, 90) &&
      isNum(v["lon"], -180, 180)
    ) {
      return { id: "device", name, country: "", lat: v["lat"], lon: v["lon"], timeZone: zone };
    }
    return DEFAULT_PLACE;
  }
  return (typeof v["id"] === "string" ? cityById(v["id"]) : undefined) ?? DEFAULT_PLACE;
}

export function loadSettings(storage: StorageLike, releaseBuild: boolean): Settings {
  void releaseBuild;
  const todosRaw = read(storage, "todos");
  const noteRaw = read(storage, "note");
  const hauntRaw = read(storage, "haunt");
  const budgetRaw = read(storage, "budget");
  return {
    place: placeFrom(read(storage, "place")),
    todos: Array.isArray(todosRaw) ? normaliseTodos(todosRaw) : null,
    note: typeof noteRaw === "string" ? noteRaw.slice(0, MAX_NOTE_CHARS) : "",
    haunt: typeof hauntRaw === "boolean" ? hauntRaw : null,
    partialCut: read(storage, "partialCut") === true,
    sections: sectionsFrom(read(storage, "sections")),
    budgetCm: (BUDGET_CHOICES as readonly unknown[]).includes(budgetRaw) ? (budgetRaw as number) : DEFAULT_BUDGET_CM,
  };
}

/** The Daily Haunt switch: a saved choice wins, else it is on in the release build. */
export function hauntOn(settings: Settings, releaseBuild: boolean): boolean {
  return settings.haunt ?? releaseBuild;
}

export function saveSetting(storage: StorageLike, name: SettingName, value: unknown): void {
  try {
    storage.setItem(keyFor(name), JSON.stringify(value));
  } catch {
    // The value is kept for the session by the caller.
  }
}

export { CITIES };
