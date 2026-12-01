import fc from "fast-check";
import { describe, expect, test } from "vitest";
import {
  GENERIC_58MM,
  MUNBYN_ITPP047,
  loadSettings,
  saveSettings,
  storageKey,
  withPrintWidth,
  type StorageLike,
  type WebDeviceProfile,
} from "../src/index.js";

// Feature: browser-printing, Property 22: Settings stay under their own name
// Validates: Requirements 4.3, 4.6, 4.7, 4.8, 4.9

function memoryStorage(): StorageLike & { map: Map<string, string> } {
  const map = new Map<string, string>();
  return {
    map,
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => void map.set(key, value),
  };
}

const appName = fc.stringMatching(/^[A-Za-z0-9-]{1,24}$/);
const widthArb = fc.constantFrom(384, 512, 576);
const baseArb = fc.constantFrom(MUNBYN_ITPP047, GENERIC_58MM);
const profileArb: fc.Arbitrary<WebDeviceProfile> = fc.tuple(baseArb, widthArb).map(([base, width]) => {
  const sized = withPrintWidth(base, width);
  if (!sized.ok) throw new Error("test setup");
  return sized.profile;
});

describe("Property 22: Settings stay under their own name", () => {
  test("the key holds the app name", () => {
    fc.assert(
      fc.property(appName, (name) => {
        const key = storageKey(name);
        expect(key).toEqual({ ok: true, key: `tickertape:${name}:device` });
      }),
      { numRuns: 100 },
    );
  });

  test("a saved profile loads back with the same print width and paper width", () => {
    fc.assert(
      fc.property(appName, profileArb, baseArb, (name, profile, fallback) => {
        const storage = memoryStorage();
        saveSettings(storage, name, profile);
        const loaded = loadSettings(storage, name, fallback);
        expect(loaded.printer.paperWidth).toBe(profile.printer.paperWidth);
        expect(loaded.printer.printHeadWidth).toBe(profile.printer.printHeadWidth);
        expect(loaded.web.paperMm).toBe(profile.web.paperMm);
      }),
      { numRuns: 100 },
    );
  });

  test("what is saved is exactly the profile name, paperMm and printWidth as JSON", () => {
    fc.assert(
      fc.property(appName, profileArb, (name, profile) => {
        const storage = memoryStorage();
        saveSettings(storage, name, profile);
        const raw = storage.map.get(`tickertape:${name}:device`);
        expect(raw).toBeDefined();
        expect(JSON.parse(raw!)).toEqual({
          profile: profile.name,
          paperMm: profile.web.paperMm,
          printWidth: profile.printer.paperWidth,
        });
      }),
      { numRuns: 100 },
    );
  });

  test("two different app names never share a key, and one app does not read another's setting", () => {
    fc.assert(
      fc.property(appName, appName, profileArb, (a, b, profile) => {
        fc.pre(a !== b);
        const ka = storageKey(a);
        const kb = storageKey(b);
        expect(ka.ok && kb.ok && ka.key !== kb.key).toBe(true);
        const storage = memoryStorage();
        saveSettings(storage, a, profile);
        expect(loadSettings(storage, b, MUNBYN_ITPP047)).toEqual(MUNBYN_ITPP047);
      }),
      { numRuns: 100 },
    );
  });

  test("names that are empty or hold other characters are refused", () => {
    const bad = fc.oneof(
      fc.constant(""),
      fc.string({ minLength: 1, maxLength: 12 }).filter((s) => !/^[A-Za-z0-9-]+$/.test(s)),
      fc.constantFrom("a:b", "a b", "a_b", "../x", "é"),
    );
    fc.assert(
      fc.property(bad, profileArb, (name, profile) => {
        const key = storageKey(name);
        expect(key.ok).toBe(false);
        if (!key.ok) expect(key.error.field).toBe("appName");
        const storage = memoryStorage();
        saveSettings(storage, name, profile);
        expect(storage.map.size).toBe(0);
        expect(loadSettings(storage, name, MUNBYN_ITPP047)).toEqual(MUNBYN_ITPP047);
      }),
      { numRuns: 100 },
    );
  });

  test("stored text that is not JSON, has wrong types or a width of 500 gives the fallback", () => {
    const junk = fc.oneof(
      fc.string({ maxLength: 40 }).filter((s) => {
        try {
          JSON.parse(s);
          return false;
        } catch {
          return true;
        }
      }),
      fc.constantFrom(
        "null",
        "42",
        '"text"',
        "[]",
        "{}",
        '{"profile":"munbyn-itpp047","paperMm":80,"printWidth":500}',
        '{"profile":"munbyn-itpp047","paperMm":70,"printWidth":576}',
        '{"profile":"munbyn-itpp047","paperMm":"80","printWidth":576}',
        '{"profile":7,"paperMm":80,"printWidth":576}',
        '{"profile":"munbyn-itpp047","paperMm":80,"printWidth":"576"}',
        '{"profile":"munbyn-itpp047","paperMm":80}',
      ),
    );
    fc.assert(
      fc.property(appName, junk, baseArb, (name, text, fallback) => {
        const storage = memoryStorage();
        storage.setItem(`tickertape:${name}:device`, text);
        expect(loadSettings(storage, name, fallback)).toEqual(fallback);
      }),
      { numRuns: 100 },
    );
  });

  test("nothing saved gives the fallback", () => {
    expect(loadSettings(memoryStorage(), "stories", GENERIC_58MM)).toEqual(GENERIC_58MM);
  });

  test("a storage that throws does not throw out of saveSettings or loadSettings", () => {
    const broken: StorageLike = {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("full");
      },
    };
    fc.assert(
      fc.property(appName, profileArb, (name, profile) => {
        expect(() => saveSettings(broken, name, profile)).not.toThrow();
        expect(loadSettings(broken, name, MUNBYN_ITPP047)).toEqual(MUNBYN_ITPP047);
      }),
      { numRuns: 100 },
    );
  });
});
