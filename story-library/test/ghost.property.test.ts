import fc from "fast-check";
import { describe, it } from "vitest";
import { shelvesWithoutGhost } from "../src/select.js";
import type { Shelf } from "../src/types.js";
import { SHELVES } from "../src/words.js";

describe("shelvesWithoutGhost", () => {
  it("Property 19: The ghost report is honest", () => {
    // Feature: story-library, Property 19: The ghost report is honest
    fc.assert(
      fc.property(
        fc.array(fc.record({ shelf: fc.constantFrom<Shelf>(1, 3, 5), ghost: fc.boolean() }), { maxLength: 20 }),
        (stories) => {
          const expected = SHELVES.filter((s) => !stories.some((x) => x.shelf === s && x.ghost));
          return JSON.stringify(shelvesWithoutGhost(stories)) === JSON.stringify(expected);
        },
      ),
      { numRuns: 100 },
    );
  });
});
