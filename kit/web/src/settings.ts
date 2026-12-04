import { PRINT_WIDTHS, withPrintWidth, type WebDeviceProfile } from "./profile.js";

// Saved printer setting (browser-printing, Requirement 4). The site, the Story dispenser and the
// Morning Paper share one printer, so they share one key.

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem?(key: string): void;
}

export interface SavedSettings {
  profile: string;
  paperMm: 58 | 80;
  printWidth: 384 | 512 | 576;
}

/** The one key for the paper size and print width. `1` is the version of the saved shape. */
export const PRINTER_KEY = "tickertape:printer:1";

/** The per-page keys of older builds, in the order they are carried over: the Morning Paper's first, then the Story dispenser's. */
export const LEGACY_KEYS: readonly string[] = ["paper:device", "stories:device"];

function readSaved(text: string): SavedSettings | null {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return null;
  }
  if (typeof value !== "object" || value === null) return null;
  const { profile, paperMm, printWidth } = value as Record<string, unknown>;
  if (typeof profile !== "string") return null;
  if (paperMm !== 58 && paperMm !== 80) return null;
  if (!(PRINT_WIDTHS as readonly unknown[]).includes(printWidth)) return null;
  return { profile, paperMm, printWidth: printWidth as SavedSettings["printWidth"] };
}

/**
 * The fallback with the saved print width and paper width applied. Anything that cannot be used
 * gives the fallback itself. It never throws and never shows the saved text.
 * With no shared setting yet, the first usable older per-page one is carried over. Then every
 * older per-page key is removed, so only the shared key is kept.
 */
export function loadSettings(storage: StorageLike, fallback: WebDeviceProfile): WebDeviceProfile {
  let saved: SavedSettings | null = null;
  try {
    const text = storage.getItem(PRINTER_KEY);
    if (text !== null) saved = readSaved(text);
    if (text === null) {
      for (const key of LEGACY_KEYS) {
        const old = storage.getItem(key);
        saved = old === null ? null : readSaved(old);
        if (saved !== null) {
          storage.setItem(PRINTER_KEY, JSON.stringify(saved));
          break;
        }
      }
    }
    for (const key of LEGACY_KEYS) storage.removeItem?.(key);
  } catch {
    // a storage that throws gives the fallback, or what was read before it threw
  }
  if (saved === null) return fallback;
  const sized = withPrintWidth(fallback, saved.printWidth);
  if (!sized.ok) return fallback;
  return { ...sized.profile, web: { ...sized.profile.web, paperMm: saved.paperMm } };
}

/** Keeps the setting for the session and carries on WHEN the storage refuses. */
export function saveSettings(storage: StorageLike, profile: WebDeviceProfile): void {
  const width = profile.printer.paperWidth;
  if (!(PRINT_WIDTHS as readonly number[]).includes(width)) return;
  const saved: SavedSettings = {
    profile: profile.name,
    paperMm: profile.web.paperMm,
    printWidth: width as SavedSettings["printWidth"],
  };
  try {
    storage.setItem(PRINTER_KEY, JSON.stringify(saved));
  } catch {
    // shortcut: a refused write is dropped, so the choice is lost on reload. Upgrade if apps need an in-memory copy.
  }
}
