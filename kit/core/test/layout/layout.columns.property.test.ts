import fc from "fast-check";
import { expect, test } from "vitest";
import type { ReceiptDocument } from "../../src/types.js";
import { printerProfileArbitrary, plainStyledTextArbitrary } from "./arbitraries.js";
import { normalized, pageOf } from "./layout.helpers.js";

// Feature: receipt-layout, Property 6: Columns formula, checked through layout

const doc = (parts: unknown[]) => ({ version: 1, parts }) as unknown as ReceiptDocument;

test("Property 6: a text line holds floor(width / cellWidth) cells and the leftover holds nothing", () => {
  fc.assert(
    fc.property(printerProfileArbitrary, plainStyledTextArbitrary, fc.integer({ min: 0, max: 80 }), (profile, text, indent) => {
      const normal = normalized(profile);
      const { cellWidth } = normal.font;
      const page = pageOf(doc([{ name: "textLine", text, indent }]), profile);
      // The indent is limited so one cell stays free.
      const indentDots = Math.min(indent * cellWidth, Math.max(0, normal.contentWidth - cellWidth));
      const columns = Math.floor((normal.contentWidth - indentDots) / cellWidth);
      const right = normal.placementOffset + indentDots + columns * cellWidth;
      for (const item of page.placedItems) {
        expect(item.x).toBeGreaterThanOrEqual(normal.placementOffset + indentDots);
        expect(item.x + item.width).toBeLessThanOrEqual(right);
        // A limited indent can leave the text off the cell grid by less than one cell.
      }
      // An indent that left less than one cell is reported.
      const limited = indent * cellWidth > Math.max(0, normal.contentWidth - cellWidth);
      expect(page.layoutReport.some((n) => n.kind === "truncated" && n["truncation"] === "indent")).toBe(limited);
    }),
    { numRuns: 200 },
  );
});

test("Property 6: list markers and table columns keep every cell inside the Content_Width cells", () => {
  const item = { name: "listItem", text: [{ text: "alpha beta gamma delta", bold: false }] };
  const table = {
    name: "table",
    columns: [{}, { priority: 10 }, { priority: 20 }],
    rows: [[[{ text: "name one", bold: false }], [{ text: "12", bold: false }], [{ text: "3.50", bold: false }]]],
  };
  fc.assert(
    fc.property(printerProfileArbitrary, fc.constantFrom("bullet", "numbered"), (profile, markerStyle) => {
      const normal = normalized(profile);
      const right = normal.placementOffset + Math.floor(normal.contentWidth / normal.font.cellWidth) * normal.font.cellWidth;
      const page = pageOf(doc([{ name: "list", markerStyle, items: [item, item] }, table]), profile);
      for (const placed of page.placedItems) {
        expect(placed.x + placed.width).toBeLessThanOrEqual(right);
        expect((placed.x - normal.placementOffset) % normal.font.cellWidth).toBe(0);
      }
    }),
    { numRuns: 200 },
  );
});
