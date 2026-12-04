import fc from "fast-check";
import { describe, expect, test } from "vitest";
import {
  GENERIC_58MM,
  MUNBYN_ITPP047,
  loadSettings,
  saveSettings,
  PRINTER_KEY,
  withPrintWidth,
  type StorageLike,
  type WebDeviceProfile,
} from "../src/index.js";

// Feature: browser-printing, Property 22: One shared setting
// Validates: Requirements 4.3, 4.6, 4.7, 4.8, 4.9, 4.10, 4.11

function memoryStorage(): StorageLike & { map: Map<string, string> } {
  const map = new Map<string, string>();
  return {
    map,
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => void map.set(key, value),
    removeItem: (key) => void map.delete(key),
  };
}

const widthArb = fc.constantFrom(384, 512, 576);
const baseArb = fc.constantFrom(MUNBYN_ITPP047, GENERIC_58MM);
const profileArb: fc.Arbitrary<WebDeviceProfile> = fc.tuple(baseArb, widthArb).map(([base, width]) => {
  const sized = withPrintWidth(base, width);
  if (!sized.ok) throw new Error("test setup");
  return sized.profile;
});

describe("Property 22: One shared setting", () => {
  test("a saved profile loads back with the same print width and paper width", () => {
    fc.assert(
      fc.property(profileArb, baseArb, (profile, fallback) => {
        const storage = memoryStorage();
        saveSettings(storage, profile);
        const loaded = loadSettings(storage, fallback);
        expect(loaded.printer.paperWidth).toBe(profile.printer.paperWidth);
        expect(loaded.printer.printHeadWidth).toBe(profile.printer.printHeadWidth);
        expect(loaded.web.paperMm).toBe(profile.web.paperMm);
      }),
      { numRuns: 100 },
    );
  });

  test("what is saved is exactly the profile name, paperMm and printWidth as JSON", () => {
    fc.assert(
      fc.property(profileArb, (profile) => {
        const storage = memoryStorage();
        saveSettings(storage, profile);
        const raw = storage.map.get(PRINTER_KEY);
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

  test("a second page on the same storage sees the saved paper", () => {
    fc.assert(
      fc.property(profileArb, (profile) => {
        const storage = memoryStorage();
        saveSettings(storage, profile);
        const other = loadSettings(storage, MUNBYN_ITPP047);
        expect(other.printer.paperWidth).toBe(profile.printer.paperWidth);
        expect(other.web.paperMm).toBe(profile.web.paperMm);
        expect([...storage.map.keys()]).toEqual([PRINTER_KEY]);
      }),
      { numRuns: 50 },
    );
  });

  const old = (paperMm: number, printWidth: number): string => JSON.stringify({ profile: "x", paperMm, printWidth });

  test("with no shared key, the Morning Paper's old key is carried over before the Story dispenser's, and both old keys go", () => {
    const storage = memoryStorage();
    storage.setItem("stories:device", old(80, 576));
    storage.setItem("paper:device", old(58, 384));
    const loaded = loadSettings(storage, MUNBYN_ITPP047);
    expect([loaded.web.paperMm, loaded.printer.paperWidth]).toEqual([58, 384]);
    expect([...storage.map.keys()]).toEqual([PRINTER_KEY]);
    expect(loadSettings(storage, MUNBYN_ITPP047).printer.paperWidth).toBe(384);
  });

  test("with only the Story dispenser's old key, that one is carried over", () => {
    const storage = memoryStorage();
    storage.setItem("stories:device", old(58, 384));
    expect(loadSettings(storage, MUNBYN_ITPP047).printer.paperWidth).toBe(384);
    expect([...storage.map.keys()]).toEqual([PRINTER_KEY]);
  });

  test("an unusable Morning Paper key falls through to the Story dispenser's", () => {
    const storage = memoryStorage();
    storage.setItem("paper:device", "not json");
    storage.setItem("stories:device", old(58, 384));
    expect(loadSettings(storage, MUNBYN_ITPP047).printer.paperWidth).toBe(384);
    expect([...storage.map.keys()]).toEqual([PRINTER_KEY]);
  });

  test("a shared key beats the old keys, which are still removed", () => {
    const storage = memoryStorage();
    storage.setItem(PRINTER_KEY, old(80, 576));
    storage.setItem("paper:device", old(58, 384));
    storage.setItem("stories:device", old(58, 384));
    expect(loadSettings(storage, GENERIC_58MM).printer.paperWidth).toBe(576);
    expect([...storage.map.keys()]).toEqual([PRINTER_KEY]);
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
      fc.property(junk, baseArb, (text, fallback) => {
        const storage = memoryStorage();
        storage.setItem(PRINTER_KEY, text);
        expect(loadSettings(storage, fallback)).toEqual(fallback);
      }),
      { numRuns: 100 },
    );
  });

  test("nothing saved gives the fallback", () => {
    expect(loadSettings(memoryStorage(), GENERIC_58MM)).toEqual(GENERIC_58MM);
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
      fc.property(profileArb, (profile) => {
        expect(() => saveSettings(broken, profile)).not.toThrow();
        expect(loadSettings(broken, MUNBYN_ITPP047)).toEqual(MUNBYN_ITPP047);
      }),
      { numRuns: 100 },
    );
  });
});
