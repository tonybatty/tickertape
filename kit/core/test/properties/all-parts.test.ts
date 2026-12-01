import fc from "fast-check";
import { describe, expect, test } from "vitest";
import { standardRegistry } from "../../src/parts/index.js";
import { validate } from "../../src/validate/index.js";
import { allPartsDocumentArbitrary, type GeneratedDocument } from "../support/arbitraries.js";
import { rebuildDocument } from "../support/rebuild.js";

// Feature: receipt-document, Property 12: Core properties hold for documents containing every Part
// Validates: Requirements 13.12

function contains(value: unknown, name: string): boolean {
  if (Array.isArray(value)) return value.some((item) => contains(item, name));
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  return record["name"] === name || Object.values(record).some((inner) => contains(inner, name));
}

describe("Property 12: Core properties hold for documents containing every Part", () => {
  for (const name of standardRegistry.names) {
    test(`${name}: round-trip, idempotence, no-throw and Builder validity`, () => {
      const documents = allPartsDocumentArbitrary(standardRegistry).filter((doc) =>
        contains(doc.parts, name),
      );
      fc.assert(
        fc.property(documents, (doc: GeneratedDocument) => {
          // Round-trip (Property 1)
          const trip = validate(JSON.parse(JSON.stringify(doc)), standardRegistry);
          expect(trip.ok).toBe(true);
          if (!trip.ok) return;
          expect(trip.document).toEqual(doc);

          // Idempotence (Property 2)
          const again = validate(trip.document, standardRegistry);
          expect(again.ok).toBe(true);
          if (again.ok) expect(again.document).toEqual(trip.document);

          // No-throw (Property 3)
          expect(() => validate(doc, standardRegistry)).not.toThrow();

          // Builder validity (Property 5)
          const built = rebuildDocument(doc);
          expect(built.ok).toBe(true);
          if (built.ok) expect(built.document).toEqual(doc);
        }),
        { numRuns: 25 },
      );
    });
  }
});
