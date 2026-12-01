import fc from "fast-check";
import { expect, test } from "vitest";
import { cutDocumentArbitrary, flatDocumentArbitrary, lengthOf, wide } from "./budget.helpers.js";
import { pageOf } from "./layout.helpers.js";

// Feature: receipt-layout, Property 31: A document that already fits its budget is laid out unchanged

test("Property 31: A document that already fits its budget is laid out unchanged", () => {
  fc.assert(
    fc.property(fc.oneof(flatDocumentArbitrary, cutDocumentArbitrary), fc.double({ min: 0, max: 50, noNaN: true }), (document, slack) => {
      const budget = lengthOf(document) + slack;
      expect(pageOf(document, wide, budget)).toEqual(pageOf(document, wide));
    }),
    { numRuns: 200 },
  );
});
