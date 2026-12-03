// Feature: morning-paper, Property 22: Saved settings come back, and bad ones never break the app
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { CITIES, DEFAULT_PLACE } from "../../src/receipt/cities.js";
import { BUDGET_CHOICES, DEFAULT_BUDGET_CM, EXAMPLE_TODOS, hauntOn, keyFor, loadSettings, saveSetting } from "../../src/receipt/store.js";
import { fakeStorage } from "../fakes/fake-storage.js";

const todoArb = fc.array(fc.stringMatching(/^[A-Za-z][A-Za-z ]{0,40}[a-z]$/), { maxLength: 8 });

describe("Property 22: Saved settings come back, and bad ones never break the app", () => {
  it("round trips", () => {
    fc.assert(
      fc.property(
        fc.constantFrom(...CITIES),
        todoArb,
        fc.string({ maxLength: 100 }),
        fc.boolean(),
        fc.boolean(),
        fc.constantFrom(...BUDGET_CHOICES),
        (place, todos, note, haunt, partialCut, budget) => {
          const s = fakeStorage();
          saveSetting(s, "place", place);
          saveSetting(s, "todos", todos);
          saveSetting(s, "note", note);
          saveSetting(s, "haunt", haunt);
          saveSetting(s, "partialCut", partialCut);
          saveSetting(s, "budget", budget);
          const loaded = loadSettings(s, false);
          expect(loaded.place).toEqual(place);
          expect(loaded.todos).toEqual(todos.map((t) => t.trim().replace(/\s+/g, " ")));
          expect(loaded.note).toBe(note);
          expect(loaded.haunt).toBe(haunt);
          expect(loaded.partialCut).toBe(partialCut);
          expect(loaded.budgetCm).toBe(budget);
          for (const key of s.map.keys()) expect(key.startsWith("paper.")).toBe(true);
        },
      ),
      { numRuns: 100 },
    );
  });

  it("falls back for each bad value alone and never throws", () => {
    const bad = fc.oneof(fc.string(), fc.constant("{not json"), fc.constant("null"), fc.constant('{"id":"atlantis"}'), fc.constant("123"), fc.constant('{"id":"device","lat":200,"lon":0,"name":"x","timeZone":"UTC"}'));
    fc.assert(
      fc.property(bad, bad, bad, bad, (place, todos, budget, haunt) => {
        const s = fakeStorage({ [keyFor("place")]: place, [keyFor("todos")]: todos, [keyFor("budget")]: budget, [keyFor("haunt")]: haunt });
        const loaded = loadSettings(s, true);
        expect(CITIES.some((c) => c.id === loaded.place.id) || loaded.place.id === "device").toBe(true);
        expect((BUDGET_CHOICES as readonly number[]).includes(loaded.budgetCm)).toBe(true);
        expect(loaded.todos === null || Array.isArray(loaded.todos)).toBe(true);
        expect(loaded.haunt === null || typeof loaded.haunt === "boolean").toBe(true);
      }),
      { numRuns: 100 },
    );
  });

  it("starts at 45 cm, so every section fits (spec paper-calm, replacing fix-default-length)", () => {
    expect(DEFAULT_BUDGET_CM).toBe(45);
    expect((BUDGET_CHOICES as readonly number[]).includes(35)).toBe(true);
    expect(loadSettings(fakeStorage({}), true).budgetCm).toBe(45);
    // A saved choice still wins, and a saved 60 stays valid.
    expect(loadSettings(fakeStorage({ [keyFor("budget")]: "60" }), true).budgetCm).toBe(60);
  });

  it("survives a throwing setItem, gives examples and the haunt default", () => {
    const s = fakeStorage({}, { throwOnSet: true });
    expect(() => saveSetting(s, "note", "x")).not.toThrow();
    const loaded = loadSettings(s, false);
    expect(loaded.place).toEqual(DEFAULT_PLACE);
    expect(loaded.todos).toBeNull();
    expect(EXAMPLE_TODOS).toEqual(["Phone the dentist", "Buy milk"]);
    expect(hauntOn(loaded, true)).toBe(true);
    expect(hauntOn(loaded, false)).toBe(false);
    expect(hauntOn({ ...loaded, haunt: false }, true)).toBe(false);
  });
});
