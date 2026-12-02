import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { shelvesThinOnDark, shelvesWithoutGhost } from "../src/select.js";
import type { Mark, Shelf } from "../src/types.js";
import { DARK_TARGET, SHELVES, isDark } from "../src/words.js";

const itemsArb = fc.array(
  fc.record({ shelf: fc.constantFrom<Shelf>(1, 3, 5), mark: fc.constantFrom<Mark>("ghost", "dark", "neither") }),
  { maxLength: 30 },
);

describe("the ghost and dark reports", () => {
  it("Property 6: The ghost and dark reports are honest", () => {
    // Feature: dark-tales, Property 6: The ghost and dark reports are honest
    fc.assert(
      fc.property(itemsArb, (stories) => {
        const noGhost = SHELVES.filter((s) => !stories.some((x) => x.shelf === s && x.mark === "ghost"));
        const thin = SHELVES.filter((s) => stories.filter((x) => x.shelf === s && (x.mark === "ghost" || x.mark === "dark")).length < 4);
        return (
          JSON.stringify(shelvesWithoutGhost(stories)) === JSON.stringify(noGhost) &&
          JSON.stringify(shelvesThinOnDark(stories)) === JSON.stringify(thin)
        );
      }),
      { numRuns: 100 },
    );
  });

  it("Property 6: isDark is true exactly for ghost and dark, and the target is four", () => {
    // Feature: dark-tales, Property 6: The ghost and dark reports are honest
    expect(isDark("ghost")).toBe(true);
    expect(isDark("dark")).toBe(true);
    expect(isDark("neither")).toBe(false);
    expect(DARK_TARGET).toBe(4);
  });

  it("counts a ghost story as a dark tale", () => {
    const three = (mark: Mark): { shelf: Shelf; mark: Mark }[] => [1, 2, 3].map(() => ({ shelf: 1 as Shelf, mark }));
    expect(shelvesThinOnDark([...three("ghost"), { shelf: 1, mark: "dark" }])).toEqual([3, 5]);
    expect(shelvesThinOnDark(three("dark"))).toEqual([1, 3, 5]);
  });
});
