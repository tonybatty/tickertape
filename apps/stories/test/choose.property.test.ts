import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { chooseStory, emptyMemory, offerFor, type Memory } from "../src/choose.js";
import { nearestShelf } from "../src/shelves.js";
import type { ShownStory } from "../src/story.js";
import { arbLibrary, arbMemory, arbRandom, arbShelf } from "./helpers/arbitraries.js";
import { fixedLibrary } from "./helpers/stories.js";

const RUNS = { numRuns: 150 };
const dark = (s: ShownStory): boolean => s.mark !== "neither";
const poolOf = (lib: readonly ShownStory[], shelf: number, darkTales: boolean): ShownStory[] =>
  lib.filter((s) => s.shelf === shelf && (!darkTales || dark(s)));

const arbCase = fc
  .tuple(arbLibrary, arbShelf, fc.boolean())
  .chain(([library, shelf, darkTales]) => fc.tuple(fc.constant(library), fc.constant(shelf), fc.constant(darkTales), arbMemory(library), arbRandom));

function deepFreeze<T>(value: T): T {
  if (typeof value === "object" && value !== null) {
    for (const v of Object.values(value)) deepFreeze(v);
    Object.freeze(value);
  }
  return value;
}

describe("choosing a story", () => {
  // Feature: story-dispenser, Property 1: A story comes from the Pool
  it("Property 1: A story comes from the Pool", () => {
    fc.assert(
      fc.property(arbCase, ([library, shelf, darkTales, memory, random]) => {
        const out = chooseStory({ stories: library, shelf, darkTales, memory, random });
        if (out.kind !== "story") return;
        const pool = poolOf(library, shelf, darkTales);
        expect(pool.map((s) => s.id)).toContain(out.story.id);
        const seen = new Set(memory[shelf].seen);
        const unseenGhosts = pool.filter((s) => s.mark === "ghost" && !seen.has(s.id));
        if (darkTales && unseenGhosts.some((g) => g.id !== memory[shelf].last)) {
          expect(out.story.mark).toBe("ghost");
        }
        expect(out.memory[shelf].last).toBe(out.story.id);
        expect(out.memory[shelf].seen).toContain(out.story.id);
      }),
      RUNS,
    );
  });

  // Feature: story-dispenser, Property 6: An empty Pool gives an Offer and no story
  it("Property 6: An empty Pool gives an Offer and no story", () => {
    fc.assert(
      fc.property(arbCase, ([library, shelf, darkTales, memory, random]) => {
        const out = chooseStory({ stories: library, shelf, darkTales, memory, random });
        expect(out.kind === "offer").toBe(poolOf(library, shelf, darkTales).length === 0);
      }),
      RUNS,
    );
  });

  // Feature: story-dispenser, Property 2: A round prints every story once
  it("Property 2: A round prints every story once", () => {
    fc.assert(
      fc.property(arbLibrary, arbShelf, fc.boolean(), arbRandom, (library, shelf, darkTales, random) => {
        const pool = poolOf(library, shelf, darkTales);
        if (pool.length === 0) return;
        let memory: Memory = emptyMemory;
        for (let round = 0; round < 2; round++) {
          const ids: string[] = [];
          for (let i = 0; i < pool.length; i++) {
            const out = chooseStory({ stories: library, shelf, darkTales, memory, random });
            if (out.kind !== "story") throw new Error("offer inside a round");
            ids.push(out.story.id);
            memory = out.memory;
          }
          expect([...ids].sort()).toEqual(pool.map((s) => s.id).sort());
        }
      }),
      RUNS,
    );
  });

  // Feature: story-dispenser, Property 3: A new round never repeats the last story
  it("Property 3: A new round never repeats the last story", () => {
    fc.assert(
      fc.property(arbLibrary, arbShelf, fc.boolean(), arbRandom, (library, shelf, darkTales, random) => {
        const pool = poolOf(library, shelf, darkTales);
        if (pool.length < 2) return;
        let memory: Memory = emptyMemory;
        let last = "";
        for (let i = 0; i < pool.length * 3; i++) {
          const out = chooseStory({ stories: library, shelf, darkTales, memory, random });
          if (out.kind !== "story") throw new Error("offer");
          if (i > 0) expect(out.story.id).not.toBe(last);
          last = out.story.id;
          memory = out.memory;
        }
      }),
      RUNS,
    );
  });

  // Feature: story-dispenser, Property 4: A print changes one shelf's Memory and nothing else
  it("Property 4: A print changes one shelf's Memory and nothing else", () => {
    fc.assert(
      fc.property(arbCase, ([library, shelf, darkTales, memory, random]) => {
        const before = JSON.stringify({ library, memory });
        deepFreeze(library);
        deepFreeze(memory);
        const out = chooseStory({ stories: library, shelf, darkTales, memory, random });
        expect(JSON.stringify({ library, memory })).toBe(before);
        if (out.kind !== "story") return;
        for (const other of [1, 3, 5] as const) if (other !== shelf) expect(out.memory[other]).toBe(memory[other]);
        const poolIds = new Set(poolOf(library, shelf, darkTales).map((s) => s.id));
        for (const id of memory[shelf].seen) if (!poolIds.has(id)) expect(out.memory[shelf].seen).toContain(id);
      }),
      RUNS,
    );
  });

  // Feature: story-dispenser, Property 5: The same inputs give the same result
  it("Property 5: The same inputs give the same result", () => {
    fc.assert(
      fc.property(arbCase, ([library, shelf, darkTales, memory]) => {
        const make = () => {
          let n = 0;
          return () => [0.1, 0.7, 0.4][n++ % 3]!;
        };
        const a = chooseStory({ stories: library, shelf, darkTales, memory, random: make() });
        const b = chooseStory({ stories: library, shelf, darkTales, memory, random: make() });
        expect(a).toEqual(b);
      }),
      RUNS,
    );
  });

  // Feature: story-dispenser, Property 7: No dead buttons
  it("Property 7: No dead buttons", () => {
    fc.assert(
      fc.property(arbCase, ([library, shelf, darkTales, memory, random]) => {
        const out = chooseStory({ stories: library, shelf, darkTales, memory, random });
        if (out.kind !== "offer") return;
        if (library.length === 0) {
          expect(out.offer.reason).toBe("empty-build");
          expect(out.offer.choices).toEqual([]);
          return;
        }
        expect(out.offer.choices.length).toBeGreaterThan(0);
        for (const choice of out.offer.choices) {
          const run = chooseStory({ stories: library, shelf: choice.shelf, darkTales: choice.darkTales, memory, random });
          expect(run.kind).toBe("story");
        }
        if (out.offer.reason === "empty-shelf") {
          expect(out.offer.choices).toHaveLength(1);
          const near = nearestShelf(shelf, [...new Set(library.map((s) => s.shelf))]);
          expect(out.offer.choices[0]).toMatchObject({ shelf: near, darkTales: false });
        }
      }),
      RUNS,
    );
  });

  // Feature: story-dispenser, Property 8: The Offer follows the rules of the roadmap
  it("Property 8: The Offer follows the rules of the roadmap", () => {
    let noDarkCases = 0;
    // Half the libraries hold no ghost story and no dark tale, so the no-dark rule is reached on
    // every run (a plain random library reached it 14 times in 400 once, under the bar of 20).
    const arbLibraryOrPlain = fc.oneof(arbLibrary, arbLibrary.map((lib) => lib.map((s) => ({ ...s, mark: "neither" as const }))));
    fc.assert(
      fc.property(arbLibraryOrPlain, arbShelf, fc.boolean(), arbRandom, (library, shelf, darkTales, random) => {
        const out = chooseStory({ stories: library, shelf, darkTales, memory: emptyMemory, random });
        const onShelf = library.filter((s) => s.shelf === shelf);
        if (out.kind === "story") {
          expect(poolOf(library, shelf, darkTales).length).toBeGreaterThan(0);
          return;
        }
        const { offer } = out;
        if (library.length === 0) {
          expect(offer.reason).toBe("empty-build");
          return;
        }
        if (onShelf.length === 0) {
          expect(offer.reason).toBe("empty-shelf");
          return;
        }
        // The switch is on, the shelf has stories and none of them is a ghost story or a dark tale.
        expect(darkTales).toBe(true);
        expect(offer.reason).toBe("no-dark");
        expect(offer.title).toBe("There is no dark tale that short.");
        noDarkCases++;
        const others = ([1, 3, 5] as const).filter((n) => n !== shelf && library.some((s) => s.shelf === n && dark(s)));
        const distance = (n: number) => Math.abs(n - shelf);
        const nearest = [...others].sort((a, b) => distance(a) - distance(b) || a - b)[0];
        const last = offer.choices[offer.choices.length - 1]!;
        expect([last.shelf, last.darkTales]).toEqual([shelf, false]);
        expect(offer.choices.map((c) => [c.shelf, c.darkTales])).toEqual(
          nearest === undefined
            ? [[shelf, false]]
            : [
                [nearest, true],
                [shelf, false],
              ],
        );
      }),
      { numRuns: 400 },
    );
    // The generator must reach the rule, or the property proves nothing.
    expect(noDarkCases).toBeGreaterThan(20);
    // A Round prints its ghost stories before its dark tales.
    const lib3 = fixedLibrary().filter((s) => s.shelf === 3);
    const first = chooseStory({ stories: lib3, shelf: 3, darkTales: true, memory: emptyMemory, random: () => 0.99 });
    expect(first.kind === "story" && first.story.mark).toBe("ghost");
    expect(offerFor(fixedLibrary().filter((s) => s.shelf === 1), 1, true).choices.map((c) => [c.shelf, c.darkTales])).toEqual([[1, false]]);
  });
});
