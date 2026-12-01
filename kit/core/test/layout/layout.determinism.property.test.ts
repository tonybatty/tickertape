import fc from "fast-check";
import { expect, test } from "vitest";
import { layout } from "../../src/layout/layout.js";
import { layoutOptionsArbitrary, printerProfileArbitrary } from "./arbitraries.js";
import { anyDocumentArbitrary } from "./layout.helpers.js";

// Feature: receipt-layout, Property 3: Layout is deterministic

test("Property 3: Layout is deterministic", () => {
  fc.assert(
    fc.property(anyDocumentArbitrary, printerProfileArbitrary, layoutOptionsArbitrary, (document, profile, options) => {
      expect(layout(document, profile, options)).toEqual(layout(document, profile, options));
    }),
    { numRuns: 200 },
  );
});
