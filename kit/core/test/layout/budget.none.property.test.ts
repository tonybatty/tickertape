import fc from "fast-check";
import { expect, test } from "vitest";
import { flatDocumentArbitrary, stepsOf, wide } from "./budget.helpers.js";
import { pageOf } from "./layout.helpers.js";

// Feature: receipt-layout, Property 30: No budget means no change

test("Property 30: No budget means no change", () => {
  fc.assert(
    fc.property(flatDocumentArbitrary, (document) => {
      const page = pageOf(document, wide);
      expect(stepsOf(page.layoutReport)).toEqual([]);
      expect(page.partSpans.filter((span) => span.path.length === 2)).toHaveLength(document.parts.length);
      // The first (full) version of every Part is the one that is printed.
      const first = (document.parts[0] as unknown as { text: { text: string }[] }).text?.[0]?.text;
      if (first !== undefined) expect(page.plainText.replace(/\s+/g, " ")).toContain(first.slice(0, 20).trim());
    }),
    { numRuns: 200 },
  );
});
