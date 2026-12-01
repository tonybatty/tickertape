import fc from "fast-check";
import { expect, test } from "vitest";
import { budgeted, cutDocumentArbitrary, flatDocumentArbitrary, wide } from "./budget.helpers.js";
import { pageOf } from "./layout.helpers.js";
import type { ReceiptDocument } from "../../src/types.js";

// Feature: receipt-layout, Property 28: A length budget is met or clearly reported, and never empties the document

test("Property 28: the budget is met, or budget-exceeded is reported, and a Part is left", () => {
  fc.assert(
    fc.property(fc.oneof(flatDocumentArbitrary, cutDocumentArbitrary), fc.double({ min: 0, max: 1.2, noNaN: true }), (document, fraction) => {
      const { page, budget } = budgeted(document, fraction);
      const exceeded = page.layoutReport.some((note) => note.kind === "budget-exceeded");
      expect(page.totalLengthMm <= budget || exceeded).toBe(true);
      expect(page.partSpans.length).toBeGreaterThanOrEqual(1);
    }),
    { numRuns: 300 },
  );
});

test("a document of only cuts and cut-holding Parts cannot shrink and is reported", () => {
  const document = {
    version: 1,
    parts: [{ name: "cut" }, { name: "group", children: [{ name: "cut" }] }, { name: "cut" }],
  } as unknown as ReceiptDocument;
  const page = pageOf(document, wide, 1);
  expect(page.layoutReport.map((n) => n.kind)).toEqual(["budget-exceeded"]);
  expect(page.placedItems.filter((i) => i.kind === "cut")).toHaveLength(3);
});

test("the last Part of the document is never removed", () => {
  const document = { version: 1, parts: [{ name: "blankLine" }] } as unknown as ReceiptDocument;
  const page = pageOf(document, wide, 0.1);
  expect(page.partSpans).toHaveLength(1);
  expect(page.layoutReport.map((n) => n.kind)).toEqual(["budget-exceeded"]);
});
