import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { emptyMemory } from "../src/choose.js";
import { SEEN_KEY, SETTINGS_KEY, loadMemory, loadSettings, saveMemory, saveSettings } from "../src/settings.js";
import { arbLibrary, arbMemory } from "./helpers/arbitraries.js";
import { FakeStorage } from "./helpers/fake-storage.js";
import { fixedLibrary } from "./helpers/stories.js";

const RUNS = { numRuns: 120 };

describe("settings", () => {
  // Feature: story-dispenser, Property 10: Settings round-trip under their own keys
  it("Property 10: Settings round-trip under their own keys", () => {
    fc.assert(
      fc.property(
        fc.boolean(),
        arbLibrary.chain((lib) => fc.tuple(fc.constant(lib), arbMemory(lib))),
        (darkTales, [library, memory]) => {
          const storage = new FakeStorage();
          storage.setItem("foreign", "keep");
          saveSettings(storage, { darkTales });
          saveMemory(storage, memory);
          expect(loadSettings(storage)).toEqual({ darkTales });
          expect(loadMemory(storage, library)).toEqual(memory);
          expect(storage.keys()).toEqual(["foreign", SEEN_KEY, SETTINGS_KEY].sort());
          expect(storage.getItem("foreign")).toBe("keep");
          for (const key of [SEEN_KEY, SETTINGS_KEY]) expect(key.startsWith("stories.")).toBe(true);
        },
      ),
      RUNS,
    );
  });

  // Feature: story-dispenser, Property 11: Bad stored values give defaults and never throw
  it("Property 11: Bad stored values give defaults and never throw", () => {
    const library = fixedLibrary();
    const junk = fc.oneof(
      fc.string(),
      fc.json(),
      fc.constant('{"darkTales":"yes"}'),
      fc.constant('{"version":2,"shelves":{}}'),
      fc.constant('{"version":1,"shelves":{"1":{"seen":[1,2],"last":3}}}'),
      fc.constant('{"version":1,"shelves":{"1":{"seen":["nope","a1","a1"],"last":"zzz"},"9":{"seen":["b1"],"last":"b1"}}}'),
      fc.constant('{"other":{"seen":["a1"],"last":"a1"}}'),
      fc.constant("[]"),
      fc.constant("null"),
    );
    fc.assert(
      fc.property(junk, (text) => {
        const storage = new FakeStorage();
        storage.setItem(SETTINGS_KEY, text);
        storage.setItem(SEEN_KEY, text);
        const settings = loadSettings(storage);
        expect(typeof settings.darkTales).toBe("boolean");
        // Settings: only a JSON object with a boolean darkTales is taken; anything else is the default.
        let parsed: unknown;
        try {
          parsed = JSON.parse(text);
        } catch {
          parsed = undefined;
        }
        const dark = typeof parsed === "object" && parsed !== null ? (parsed as Record<string, unknown>)["darkTales"] : undefined;
        expect(settings).toEqual({ darkTales: typeof dark === "boolean" ? dark : true });
        // Memory: whatever comes back holds only live ids of the right shelf, no repeats, and nothing else.
        const memory = loadMemory(storage, library);
        expect(Object.keys(memory).sort()).toEqual(["1", "3", "5"]);
        for (const shelf of [1, 3, 5] as const) {
          const live = new Set(library.filter((s) => s.shelf === shelf).map((s) => s.id));
          expect(Object.keys(memory[shelf]).sort()).toEqual(["last", "seen"]);
          expect(new Set(memory[shelf].seen).size).toBe(memory[shelf].seen.length);
          for (const id of memory[shelf].seen) expect(live.has(id)).toBe(true);
          if (memory[shelf].last !== null) expect(live.has(memory[shelf].last!)).toBe(true);
        }
        // Text that is not a version 1 Memory gives the empty Memory exactly.
        const root = typeof parsed === "object" && parsed !== null && !Array.isArray(parsed) ? (parsed as Record<string, unknown>) : null;
        const shelves = root?.["shelves"];
        if (root === null || root["version"] !== 1 || typeof shelves !== "object" || shelves === null || Array.isArray(shelves)) {
          expect(memory).toEqual(emptyMemory);
        }
      }),
      RUNS,
    );
    // Fixed junk with known answers: bad ids are dropped, repeats are dropped, unknown shelves are ignored.
    const mixed = new FakeStorage();
    mixed.setItem(
      SEEN_KEY,
      '{"version":1,"shelves":{"1":{"seen":["nope","a1","a1",7],"last":"zzz"},"3":{"seen":"b1","last":"b2"},"9":{"seen":["b1"],"last":"b1"}}}',
    );
    expect(loadMemory(mixed, library)).toEqual({
      1: { seen: ["a1"], last: null },
      3: { seen: [], last: "b2" },
      5: { seen: [], last: null },
    });
    const notJson = new FakeStorage();
    notJson.setItem(SEEN_KEY, "{not json");
    expect(loadMemory(notJson, library)).toEqual(emptyMemory);
    const wrongVersion = new FakeStorage();
    wrongVersion.setItem(SEEN_KEY, '{"version":2,"shelves":{}}');
    expect(loadMemory(wrongVersion, library)).toEqual(emptyMemory);
    expect(loadSettings(undefined)).toEqual({ darkTales: true });
    expect(loadMemory(undefined, fixedLibrary())).toEqual(emptyMemory);
    const bad = new FakeStorage({ throwOnGet: true, throwOnSet: true });
    expect(loadSettings(bad)).toEqual({ darkTales: true });
    expect(loadMemory(bad, fixedLibrary())).toEqual(emptyMemory);
    expect(() => saveSettings(bad, { darkTales: false })).not.toThrow();
    expect(() => saveMemory(bad, emptyMemory)).not.toThrow();
    const wrong = new FakeStorage();
    wrong.setItem(SETTINGS_KEY, '{"darkTales":"yes"}');
    expect(loadSettings(wrong)).toEqual({ darkTales: true });
    wrong.setItem(SETTINGS_KEY, '{"darkTales":false}');
    expect(loadSettings(wrong)).toEqual({ darkTales: false });
  });

  // Feature: story-dispenser, Property 12: A loaded Memory holds only live ids
  it("Property 12: A loaded Memory holds only live ids", () => {
    fc.assert(
      fc.property(
        arbLibrary.chain((lib) => fc.tuple(fc.constant(lib), arbMemory(lib), fc.subarray(lib.map((s) => s.id)))),
        ([library, memory, dropped]) => {
          const storage = new FakeStorage();
          saveMemory(storage, memory);
          const smaller = library.filter((s) => !dropped.includes(s.id));
          const loaded = loadMemory(storage, smaller);
          for (const shelf of [1, 3, 5] as const) {
            const live = new Set(smaller.filter((s) => s.shelf === shelf).map((s) => s.id));
            expect(new Set(loaded[shelf].seen).size).toBe(loaded[shelf].seen.length);
            for (const id of loaded[shelf].seen) expect(live.has(id)).toBe(true);
            if (loaded[shelf].last !== null) expect(live.has(loaded[shelf].last!)).toBe(true);
            expect(loaded[shelf].seen).toEqual(memory[shelf].seen.filter((id) => live.has(id)));
          }
        },
      ),
      RUNS,
    );
  });

  it("uses the keys and the text of the design", () => {
    expect(SETTINGS_KEY).toBe("stories.settings");
    expect(SEEN_KEY).toBe("stories.seen");
    const storage = new FakeStorage();
    const memory = { ...emptyMemory, 5: { seen: ["poe-shadow-a-parable"], last: "poe-shadow-a-parable" } };
    saveMemory(storage, memory);
    expect(storage.getItem(SEEN_KEY)).toBe(
      '{"version":1,"shelves":{"1":{"seen":[],"last":null},"3":{"seen":[],"last":null},"5":{"seen":["poe-shadow-a-parable"],"last":"poe-shadow-a-parable"}}}',
    );
    saveSettings(storage, { darkTales: true });
    expect(storage.getItem(SETTINGS_KEY)).toBe('{"darkTales":true}');
  });
});
