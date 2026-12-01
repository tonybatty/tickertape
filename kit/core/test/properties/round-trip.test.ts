import fc from "fast-check";
import { expect, test } from "vitest";
import { standardRegistry } from "../../src/parts/index.js";
import { validate } from "../../src/validate/index.js";
import { receiptDocumentArbitrary } from "../support/arbitraries.js";

// Feature: receipt-document, Property 1: Serialization round-trip
// Validates: Requirements 1.2, 13.1

test("a JSON round trip of a valid document validates to the same document", () => {
  fc.assert(
    fc.property(receiptDocumentArbitrary(standardRegistry), (d) => {
      const result = validate(JSON.parse(JSON.stringify(d)), standardRegistry);
      expect(result.ok).toBe(true);
      if (result.ok) expect(result.document).toEqual(d);
    }),
    { numRuns: 200 },
  );
});
