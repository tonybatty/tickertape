import { PRINT_WIDTHS, withPrintWidth, type WebDeviceProfile } from "./profile.js";
import { webFail, type Result } from "./transport.js";

// Saved settings (browser-printing, Requirement 4). The apps share one web address, so each
// app's setting lives under its own name.

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export interface SavedSettings {
  profile: string;
  paperMm: 58 | 80;
  printWidth: 384 | 512 | 576;
}

const APP_NAME = /^[A-Za-z0-9-]+$/;

/** `<appName>:device`. Every settings key starts with the app name (roadmap, Stage 6), and the name holds no `:`, so two names never share a key. */
export function storageKey(appName: string): Result<{ key: string }> {
  if (typeof appName !== "string" || !APP_NAME.test(appName)) {
    return webFail("invalid-app-name", "The app name must use letters, digits and - only.", "appName");
  }
  return { ok: true, key: `${appName}:device` };
}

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
 */
export function loadSettings(storage: StorageLike, appName: string, fallback: WebDeviceProfile): WebDeviceProfile {
  const key = storageKey(appName);
  if (!key.ok) return fallback;
  let text: string | null;
  try {
    text = storage.getItem(key.key);
  } catch {
    return fallback;
  }
  if (text === null) return fallback;
  const saved = readSaved(text);
  if (saved === null) return fallback;
  const sized = withPrintWidth(fallback, saved.printWidth);
  if (!sized.ok) return fallback;
  return { ...sized.profile, web: { ...sized.profile.web, paperMm: saved.paperMm } };
}

/** Keeps the setting for the session and carries on WHEN the storage refuses. */
export function saveSettings(storage: StorageLike, appName: string, profile: WebDeviceProfile): void {
  const key = storageKey(appName);
  if (!key.ok) return;
  const width = profile.printer.paperWidth;
  if (!(PRINT_WIDTHS as readonly number[]).includes(width)) return;
  const saved: SavedSettings = {
    profile: profile.name,
    paperMm: profile.web.paperMm,
    printWidth: width as SavedSettings["printWidth"],
  };
  try {
    storage.setItem(key.key, JSON.stringify(saved));
  } catch {
    // shortcut: a refused write is dropped, so the choice is lost on reload. Upgrade if apps need an in-memory copy.
  }
}
