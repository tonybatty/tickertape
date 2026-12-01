import fc from "fast-check";
import { expect, test } from "vitest";
import { tickList } from "../../src/components/tickList.js";
import { textArbitrary } from "./arbitraries.js";
import { TEST_WIDTHS } from "./describeComponent.js";
import { everydaySkinData, halloweenSkinData, pageOf, rowsOf } from "./helpers.js";

const itemArbitrary = fc.record(
  { text: textArbitrary(1, 80, true).filter((text) => text.trim().length > 0), done: fc.boolean() },
  { requiredKeys: ["text"] },
);

// Feature: component-library, Property 19: Each tick matches its flag
test("Property 19: the first cell of item i is the done Mark when done is true and the todo Mark otherwise", () => {
  fc.assert(
    fc.property(
      fc.constantFrom(everydaySkinData, halloweenSkinData),
      fc.constantFrom(...TEST_WIDTHS),
      fc.array(itemArbitrary, { minLength: 1, maxLength: 12 }),
      (skin, width, items) => {
        const rows = rowsOf(pageOf(tickList, { items }, width, skin));
        // A row that starts an item has a Mark in its first cell. A wrapped line has a space there.
        const firsts = rows.map((row) => row[0]!).filter((cell) => cell !== " ");
        const todo = skin.marks["tickList"]!["todo"]!;
        const done = skin.marks["tickList"]!["done"]!;
        expect(firsts).toEqual(items.map((item) => (item.done === true ? done : todo)));
      },
    ),
    { numRuns: 100 },
  );
});
