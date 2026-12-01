import type { CacheStorageLike, Failure, StorageLike } from "./types.js";

/** The two apps that share one web address. */
export const APP_NAMES = ["stories", "paper"] as const;
export type AppName = (typeof APP_NAMES)[number];

/**
 * An app name is lower-case letters only, and no name is a prefix of another.
 * Because a name has no dash or dot, a dash or a dot ends it without doubt.
 */
export function validateAppNames(names: readonly string[]): { ok: true } | Failure {
  for (const name of names) {
    if (!/^[a-z]+$/.test(name)) {
      return { ok: false, field: name, message: `The app name "${name}" must be lower-case letters only.` };
    }
  }
  for (const a of names) {
    for (const b of names) {
      if (a !== b && b.startsWith(a)) {
        return { ok: false, field: a, message: `The app name "${a}" is a prefix of "${b}". Pick names where none starts another.` };
      }
    }
  }
  return { ok: true };
}

/** A cache name: `<app>-<kind>-<commit7>`. */
export function cacheName(app: string, kind: string, commit7: string): string {
  return `${app}-${kind}-${commit7}`;
}

/** A settings key: `<app>.<name>`. */
export function settingsKey(app: string, name: string): string {
  return `${app}.${name}`;
}

export function ownsCache(app: string, name: string): boolean {
  return name.startsWith(app + "-");
}

export function ownsKey(app: string, key: string): boolean {
  return key.startsWith(app + ".");
}

/**
 * Delete the caches and settings keys that one app owns, and nothing else.
 * Both apps share one origin, so a clear-everything call would wipe the other app.
 */
export async function clearOwnData(
  app: string,
  env: { caches: CacheStorageLike; storage: StorageLike },
): Promise<void> {
  for (const name of await env.caches.keys()) {
    if (ownsCache(app, name)) await env.caches.delete(name);
  }
  const keys: string[] = [];
  for (let i = 0; i < env.storage.length; i += 1) {
    const key = env.storage.key(i);
    if (key !== null) keys.push(key);
  }
  for (const key of keys) {
    if (ownsKey(app, key)) env.storage.removeItem(key);
  }
}
