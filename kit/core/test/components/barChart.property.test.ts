import fc from "fast-check";
import { expect, test } from "vitest";
import { barChart } from "../../src/components/barChart.js";
import { textArbitrary } from "./arbitraries.js";
import { TEST_WIDTHS } from "./describeComponent.js";
import { everydaySkinData, halloweenSkinData, pageOf } from "./helpers.js";

const item = fc.record({
  label: textArbitrary(1, 20, true),
  value: fc.oneof(fc.integer({ min: 0, max: 10 }), fc.integer({ min: 0, max: 1_000_000 })),
});

// Feature: component-library, Property 18: The longest value gets the longest bar
test("Property 18: bars are in item order, the largest value is widest, 0 has width 0, and width is proportional within one dot", () => {
  fc.assert(
    fc.property(
      fc.constantFrom(everydaySkinData, halloweenSkinData),
      fc.constantFrom(...TEST_WIDTHS),
      fc.array(item, { minLength: 2, maxLength: 8 }),
      (skin, width, items) => {
        const found = pageOf(barChart, { items }, width, skin)
          .placedItems.filter((bar) => bar.kind === "bar")
          .sort((a, b) => a.y - b.y);
        expect(found.map((bar) => bar.value)).toEqual(items.map((entry) => entry.value));
        const largest = Math.max(...items.map((entry) => entry.value));
        const longest = Math.max(...found.map((bar) => bar.width));
        expect(longest).toBeLessThanOrEqual(156);
        items.forEach((entry, index) => {
          const bar = found[index]!;
          if (entry.value === 0) expect(bar.width).toBe(0);
          if (entry.value === largest && largest > 0) expect(bar.width).toBe(longest);
          if (largest > 0) expect(Math.abs(bar.width - (entry.value / largest) * longest)).toBeLessThanOrEqual(1);
        });
      },
    ),
    { numRuns: 100 },
  );
});
