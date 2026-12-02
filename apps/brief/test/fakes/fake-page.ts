import type { Surface } from "@tickertape/web";
import { usePaper, type GeolocationLike, type PaperDeps } from "../../src/ui/usePaper.js";
import { fakeStorage, type FakeStorage } from "./fake-storage.js";
import { fakeFetcher } from "./fake-fetcher.js";

export const memorySurface = (): Surface & { painted: number } => {
  const s = {
    painted: 0,
    begin() {},
    paintTile() {
      s.painted += 1;
    },
    detach() {},
    clear() {},
    trim() {},
  };
  return s;
};

/** A timer the test runs by hand. */
export function manualTimers() {
  let next = 1;
  const pending = new Map<number, () => void>();
  return {
    schedule: (fn: () => void) => {
      const id = next++;
      pending.set(id, fn);
      return id;
    },
    cancel: (id: unknown) => void pending.delete(id as number),
    runAll() {
      const fns = [...pending.values()];
      pending.clear();
      for (const fn of fns) fn();
    },
    count: () => pending.size,
  };
}

export const FIXED_NOW = Date.UTC(2026, 11, 1, 7, 0);

export function fakePage(over: Partial<PaperDeps> & { storage?: FakeStorage; geolocation?: GeolocationLike } = {}) {
  const storage = over.storage ?? fakeStorage();
  const timers = manualTimers();
  const surface = memorySurface();
  const fetcher = (over.fetcher as ReturnType<typeof fakeFetcher> | undefined) ?? fakeFetcher([{ kind: "throw" }]);
  let usbCalls = 0;
  const paper = usePaper({
    storage,
    surface: () => surface,
    clock: { sleep: async () => {} },
    env: {
      get usb() {
        usbCalls += 1;
        return undefined;
      },
      isSecureContext: true,
    },
    nowMs: () => FIXED_NOW,
    release: false,
    stories: () => [],
    storiesAddress: null,
    reducedMotion: () => true,
    schedule: timers.schedule,
    cancel: timers.cancel,
    timeZone: () => "Europe/London",
    timeoutMs: 5,
    ...over,
    fetcher,
  });
  return { paper, storage, timers, surface, fetcher, usbCalls: () => usbCalls };
}
