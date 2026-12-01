import fc from "fast-check";
import { expect, test } from "vitest";
import { standardRegistry } from "../../src/parts/index.js";
import { validate } from "../../src/validate/index.js";
import { receiptDocumentArbitrary } from "../support/arbitraries.js";

// Feature: receipt-document, Property 6: Valid documents contain no null or undefined
// Validates: Requirements 4.4, 13.6

function hasNullish(value: unknown): boolean {
  if (value === null || value === undefined) return true;
  if (typeof value !== "object") return false;
  return Object.values(value).some(hasNullish);
}

test("Property 6: Valid documents contain no null or undefined", () => {
  fc.assert(
    fc.property(receiptDocumentArbitrary(standardRegistry), (d) => {
      const result = validate(d, standardRegistry);
      expect(result.ok).toBe(true);
      if (result.ok) expect(hasNullish(result.document)).toBe(false);
    }),
    { numRuns: 200 },
  );
});

test("Property 6: Valid documents contain no null or undefined (undefined option input)", () => {
  const input = { version: "1", parts: [{ name: "textLine", text: [{ text: "a", bold: false }], indent: undefined }] };
  const result = validate(input, standardRegistry);
  if (result.ok) expect(hasNullish(result.document)).toBe(false);
});
