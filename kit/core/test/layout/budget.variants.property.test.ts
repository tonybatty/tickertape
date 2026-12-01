import fc from "fast-check";
import { expect, test } from "vitest";
import { budgeted, flatDocumentArbitrary } from "./budget.helpers.js";

// Feature: receipt-layout, Property 13: Variant substitution never adds a truncation marker

test("Property 13: Variant substitution never adds a truncation marker", () => {
  fc.assert(
    fc.property(flatDocumentArbitrary, fc.double({ min: 0.05, max: 1, noNaN: true }), (document, fraction) => {
      // Every text here fits one 576 dot line of 48 cells or wraps cleanly, so nothing needs a marker.
      const { page } = budgeted(document, fraction);
      expect(page.layoutReport.some((note) => note.kind === "truncated")).toBe(false);
      expect(page.plainText).not.toContain("\u2026");
    }),
    { numRuns: 200 },
  );
});
