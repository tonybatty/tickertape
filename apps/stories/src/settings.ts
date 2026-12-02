import { settingsKey } from "@tickertape/deploy";
import type { Shelf } from "@tickertape/story-library";
import { emptyMemory, type Memory, type ShelfMemory } from "./choose.js";
import type { ShownStory } from "./story.js";

// Everything read from storage is untrusted. A missing storage, a throwing call or a bad value gives the default
// and never an error (Requirement 11.4 and 11.5). `localStorage` itself is only touched in main.ts, through browserStorage().

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}
export interface Settings {
  darkTales: boolean;
}

export const SETTINGS_KEY: string = settingsKey("stories", "settings");
export const SEEN_KEY: string = settingsKey("stories", "seen");

const SHELVES: readonly Shelf[] = [1, 3, 5];

function read(storage: StorageLike | undefined, key: string): unknown {
  try {
    const text = storage?.getItem(key);
    if (typeof text !== "string") return undefined;
    return JSON.parse(text) as unknown;
  } catch {
    return undefined;
  }
}

function write(storage: StorageLike | undefined, key: string, value: unknown): void {
  try {
    storage?.setItem(key, JSON.stringify(value));
  } catch {
    // shortcut: a refused write is dropped, so the choice is forgotten at the end of the visit.
  }
}

export function loadSettings(storage: StorageLike | undefined): Settings {
  const value = read(storage, SETTINGS_KEY);
  if (typeof value === "object" && value !== null && !Array.isArray(value)) {
    const dark = (value as Record<string, unknown>)["darkTales"];
    if (dark === true || dark === false) return { darkTales: dark };
  }
  return { darkTales: true };
}

export function saveSettings(storage: StorageLike | undefined, settings: Settings): void {
  write(storage, SETTINGS_KEY, { darkTales: settings.darkTales });
}

export function loadMemory(storage: StorageLike | undefined, stories: readonly ShownStory[]): Memory {
  const value = read(storage, SEEN_KEY);
  if (typeof value !== "object" || value === null || Array.isArray(value)) return emptyMemory;
  const root = value as Record<string, unknown>;
  if (root["version"] !== 1) return emptyMemory;
  const shelves = root["shelves"];
  if (typeof shelves !== "object" || shelves === null || Array.isArray(shelves)) return emptyMemory;
  const out = { ...emptyMemory } as Record<Shelf, ShelfMemory>;
  for (const shelf of SHELVES) {
    const entry = (shelves as Record<string, unknown>)[String(shelf)];
    if (typeof entry !== "object" || entry === null || Array.isArray(entry)) continue;
    const live = new Set(stories.filter((s) => s.shelf === shelf).map((s) => s.id));
    const rawSeen = (entry as Record<string, unknown>)["seen"];
    const seen: string[] = [];
    if (Array.isArray(rawSeen)) {
      for (const id of rawSeen) if (typeof id === "string" && live.has(id) && !seen.includes(id)) seen.push(id);
    }
    const rawLast = (entry as Record<string, unknown>)["last"];
    out[shelf] = { seen, last: typeof rawLast === "string" && live.has(rawLast) ? rawLast : null };
  }
  return out;
}

export function saveMemory(storage: StorageLike | undefined, memory: Memory): void {
  const shelf = (n: Shelf): ShelfMemory => ({ seen: [...memory[n].seen], last: memory[n].last });
  write(storage, SEEN_KEY, { version: 1, shelves: { "1": shelf(1), "3": shelf(3), "5": shelf(5) } });
}
