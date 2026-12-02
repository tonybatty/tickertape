import type { StorageLike } from "../../src/receipt/store.js";

export interface FakeStorage extends StorageLike {
  map: Map<string, string>;
}

export function fakeStorage(initial: Record<string, string> = {}, opts: { throwOnSet?: boolean } = {}): FakeStorage {
  const map = new Map(Object.entries(initial));
  return {
    map,
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      if (opts.throwOnSet) throw new Error("QuotaExceededError");
      map.set(key, value);
    },
  };
}
