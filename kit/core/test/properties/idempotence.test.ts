import fc from "fast-check";
import { expect, test } from "vitest";
import { standardRegistry } from "../../src/parts/index.js";
import { validate } from "../../src/validate/index.js";
import { receiptDocumentArbitrary } from "../support/arbitraries.js";

// Feature: receipt-document, Property 2: Validation is idempotent
// Validates: Requirements 13.2

test("validating a validated document gives an equal document", () => {
  fc.assert(
    fc.property(receiptDocumentArbitrary(standardRegistry), (d) => {
      const first = validate(d, standardRegistry);
      expect(first.ok).toBe(true);
      if (!first.ok) return;
      const second = validate(first.document, standardRegistry);
      expect(second.ok).toBe(true);
      if (second.ok) expect(second.document).toEqual(first.document);
    }),
    { numRuns: 200 },
  );
});
