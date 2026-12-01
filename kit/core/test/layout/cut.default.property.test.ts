import fc from "fast-check";
import { expect, test } from "vitest";
import { layout } from "../../src/layout/layout.js";
import type { ReceiptDocument } from "../../src/types.js";
import { anyDocumentArbitrary, profileOf } from "./layout.helpers.js";

/** A deep copy with `style: "full"` written on every cut. */
function withFull(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(withFull);
  if (typeof value === "object" && value !== null) {
    const copy: Record<string, unknown> = {};
    for (const [key, inner] of Object.entries(value)) copy[key] = withFull(inner);
    if (copy["name"] === "cut") copy["style"] = "full";
    return copy;
  }
  return value;
}

// Feature: stub-additions, Property 2: Absent options change nothing (cut part)
test("Property 2 (cut): style full written out gives the same Page, and no cutStyle key appears without style", () => {
  fc.assert(
    fc.property(anyDocumentArbitrary, fc.constantFrom(384, 512, 576), (document, width) => {
      const profile = profileOf(width);
      const plain = layout(document, profile);
      expect(layout(withFull(document) as ReceiptDocument, profile)).toEqual(plain);
      if (plain.ok) for (const item of plain.page.placedItems) expect("cutStyle" in item).toBe(false);
    }),
    { numRuns: 100 },
  );
});
