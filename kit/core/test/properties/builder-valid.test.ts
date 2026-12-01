import fc from "fast-check";
import { expect, test } from "vitest";
import { DEFAULT_LIMITS } from "../../src/limits.js";
import { standardRegistry } from "../../src/parts/index.js";
import { validate } from "../../src/validate/index.js";
import { partArbitrary, receiptDocumentArbitrary } from "../support/arbitraries.js";
import { buildFrom, rebuildDocument } from "../support/rebuild.js";

// Feature: receipt-document, Property 5: Builder output from generated inputs is always valid
// Validates: Requirements 11.5, 13.5

const buildable = [...standardRegistry.definitions.values()].filter((d) => d.name !== "listItem");

test("Property 5: Builder output from generated inputs is always valid", () => {
  fc.assert(
    fc.property(
      fc.oneof(...buildable.map((d) => partArbitrary(d, standardRegistry, DEFAULT_LIMITS, 1))),
      (generated) => {
        const built = buildFrom(undefined, generated);
        expect(built.ok).toBe(true);
        expect(built.part).toEqual(generated);
        const wrapped = { version: "1", parts: [built.part] };
        expect(validate(wrapped, standardRegistry).ok).toBe(true);
      },
    ),
    { numRuns: 300 },
  );
});

test("Property 5: Builder output from generated inputs is always valid (listItem)", () => {
  const listItem = standardRegistry.get("listItem");
  if (!listItem) throw new Error("The standard registry has no listItem.");
  fc.assert(
    fc.property(partArbitrary(listItem, standardRegistry, DEFAULT_LIMITS, 2), (generated) => {
      const built = buildFrom(undefined, generated);
      expect(built.ok).toBe(true);
      expect(built.part).toEqual(generated);
    }),
    { numRuns: 100 },
  );
});

test("Property 5: Builder output from generated inputs is always valid (documents)", () => {
  fc.assert(
    fc.property(receiptDocumentArbitrary(standardRegistry), (doc) => {
      const result = rebuildDocument(doc);
      expect(result.ok).toBe(true);
      if (result.ok) expect(result.document).toEqual(doc);
    }),
    { numRuns: 200 },
  );
});
