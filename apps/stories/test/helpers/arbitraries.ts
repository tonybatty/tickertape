import fc from "fast-check";
import type { Shelf } from "@tickertape/story-library";
import { emptyMemory, type Memory, type ShelfMemory } from "../../src/choose.js";
import type { ShownStory } from "../../src/story.js";

export const arbShelf: fc.Arbitrary<Shelf> = fc.constantFrom<Shelf>(1, 3, 5);

export const arbStory = (id: string): fc.Arbitrary<ShownStory> =>
  fc.record({
    shelf: arbShelf,
    mark: fc.constantFrom("ghost" as const, "dark" as const, "neither" as const),
    text: fc.stringMatching(/^[a-z ]{20,80}$/),
  }).map(
    ({ shelf, mark, text }): ShownStory => ({
      id,
      title: `Title ${id}`,
      author: "An Author",
      translator: null,
      shelf,
      mark,
      markReason: "test",
      text,
      status: "reviewed",
      editionYear: 1900,
      words: 10,
    }),
  );

/** 0 to 12 stories with unique ids. */
export const arbLibrary: fc.Arbitrary<ShownStory[]> = fc
  .integer({ min: 0, max: 12 })
  .chain((n) => fc.tuple(...Array.from({ length: n }, (_, i) => arbStory(`s${i}`))) as fc.Arbitrary<ShownStory[]>);

/** A Memory whose ids are drawn from the library, per shelf. */
export const arbMemory = (library: readonly ShownStory[]): fc.Arbitrary<Memory> => {
  const one = (shelf: Shelf): fc.Arbitrary<ShelfMemory> => {
    const ids = library.filter((s) => s.shelf === shelf).map((s) => s.id);
    if (ids.length === 0) return fc.constant({ seen: [], last: null });
    return fc.record({
      seen: fc.subarray(ids),
      last: fc.option(fc.constantFrom(...ids), { nil: null }),
    });
  };
  return fc.record({ 1: one(1), 3: one(3), 5: one(5) }).map((m) => ({ ...emptyMemory, ...m }) as Memory);
};

/** A `random` that returns the given numbers in turn, then repeats the last. */
export const arbRandom: fc.Arbitrary<() => number> = fc
  .array(fc.double({ min: 0, max: 1, noNaN: true, maxExcluded: true }), { minLength: 1, maxLength: 20 })
  .map((values) => {
    let i = 0;
    return () => values[Math.min(i++, values.length - 1)]!;
  });
