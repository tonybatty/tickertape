import fc from "fast-check";
import { expect, test } from "vitest";
import { layout } from "../../src/layout/layout.js";
import { bodyFont } from "../../src/raster/fonts/faces.js";
import type { ReceiptDocument } from "../../src/types.js";
import { CURRENT_VERSION } from "../../src/version.js";
import { anyDocumentArbitrary, pageOf, profileOf } from "./layout.helpers.js";

// Long words, and short numbers that always sit between words, so no Numeric_Value is wider than a size-2 line.
const textArbitrary = fc
  .array(fc.tuple(fc.stringMatching(/^[A-Za-z]{1,30}$/), fc.option(fc.stringMatching(/^[0-9]{1,3}$/), { nil: undefined })), {
    minLength: 1,
    maxLength: 8,
  })
  .map((pairs) => pairs.flatMap(([word, number]) => (number === undefined ? [word] : [word, number])).join(" "));

const docOf = (text: string, size: number, indent: number) =>
  ({ version: CURRENT_VERSION, parts: [{ name: "textLine", text: [{ text, bold: false }], size, indent }] }) as unknown as ReceiptDocument;

const reading = (items: readonly { kind: string; text?: string }[]) =>
  items.filter((item) => item.kind === "text").map((item) => item.text ?? "").join("").replace(/\s+/g, "");

// Feature: stub-additions, Property 1: A size-2 line wraps by its own columns and loses nothing
test("Property 1: A size-2 line wraps by its own columns and loses nothing", () => {
  fc.assert(
    fc.property(textArbitrary, fc.constantFrom(384, 512, 576), fc.integer({ min: 0, max: 8 }), (text, width, indent) => {
      const profile = profileOf(width, { font: bodyFont, printHeadWidth: 576 });
      const two = pageOf(docOf(text, 2, indent), profile);
      const one = pageOf(docOf(text, 1, indent), profile);
      const offset = Math.floor((576 - width) / 2);
      const perRow = new Map<number, number>();
      for (const item of two.placedItems) {
        expect(item.height).toBe(48);
        expect(item.scale).toBe(2);
        expect(item.width).toBe(Array.from(item.text ?? "").length * 24);
        expect(item.x).toBeGreaterThanOrEqual(offset);
        expect(item.x + item.width).toBeLessThanOrEqual(offset + width);
        perRow.set(item.y, (perRow.get(item.y) ?? 0) + Array.from(item.text ?? "").length);
      }
      const limit = Math.floor((width - indent * 12) / 24);
      for (const count of perRow.values()) expect(count).toBeLessThanOrEqual(limit);
      expect(reading(two.placedItems)).toBe(reading(one.placedItems));
    }),
    { numRuns: 100 },
  );
});

// Feature: stub-additions, Property 2: Absent options change nothing (size part)
test("Property 2 (size): size 1 written out gives the same Page, and no scale key appears without size", () => {
  const withSize = (value: unknown): unknown => {
    if (Array.isArray(value)) return value.map(withSize);
    if (typeof value === "object" && value !== null) {
      const copy: Record<string, unknown> = {};
      for (const [key, inner] of Object.entries(value)) copy[key] = withSize(inner);
      if (copy["name"] === "textLine") copy["size"] = 1;
      return copy;
    }
    return value;
  };
  fc.assert(
    fc.property(anyDocumentArbitrary, fc.constantFrom(384, 512, 576), (document, width) => {
      const profile = profileOf(width);
      const plain = layout(document, profile);
      const sized = layout(withSize(document) as ReceiptDocument, profile);
      expect(sized).toEqual(plain);
      if (plain.ok) for (const item of plain.page.placedItems) expect("scale" in item).toBe(false);
    }),
    { numRuns: 100 },
  );
});
