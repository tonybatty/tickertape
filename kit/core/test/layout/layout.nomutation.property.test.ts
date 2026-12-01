import fc from "fast-check";
import { expect, test } from "vitest";
import { layout } from "../../src/layout/layout.js";
import { layoutOptionsArbitrary, printerProfileArbitrary } from "./arbitraries.js";
import { anyDocumentArbitrary } from "./layout.helpers.js";

// Feature: receipt-layout, Property 2: Layout does not mutate its inputs

test("Property 2: Layout does not mutate its inputs", () => {
  fc.assert(
    fc.property(anyDocumentArbitrary, printerProfileArbitrary, layoutOptionsArbitrary, (document, profile, options) => {
      const before = structuredClone({ document, profile, options });
      layout(document, profile, options);
      expect({ document, profile, options }).toEqual(before);
    }),
    { numRuns: 200 },
  );
});
