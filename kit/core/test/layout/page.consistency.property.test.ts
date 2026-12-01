import fc from "fast-check";
import { expect, test } from "vitest";
import { printerProfileArbitrary } from "./arbitraries.js";
import { anyDocumentArbitrary, normalized, pageOf, rowsOf } from "./layout.helpers.js";

// Feature: receipt-layout, Property 26: Page bookkeeping is internally consistent

test("Property 26: Page bookkeeping is internally consistent", () => {
  fc.assert(
    fc.property(anyDocumentArbitrary, printerProfileArbitrary, (document, profile) => {
      const normal = normalized(profile);
      const { rows } = rowsOf(document.parts, normal);
      const page = pageOf(document, profile);

      // Length: all Row heights over dots per mm, plus the Cutter unless the last Row is a cut.
      const dots = rows.reduce((sum, row) => sum + row.height, 0);
      const feed = rows.length > 0 && rows[rows.length - 1]!.isCut ? 0 : normal.cutterMm;
      expect(page.totalLengthMm).toBeCloseTo(dots / normal.dotsPerMm + feed, 9);

      // Spans: in order, inside the Rows, and each one holds the next or is apart from it.
      let previousStart = -1;
      page.partSpans.forEach((span, index) => {
        expect(span.rowCount).toBeGreaterThan(0);
        expect(span.firstRow).toBeGreaterThanOrEqual(previousStart);
        previousStart = span.firstRow;
        expect(span.firstRow + span.rowCount).toBeLessThanOrEqual(rows.length);
        for (const other of page.partSpans.slice(index + 1)) {
          const apart = other.firstRow >= span.firstRow + span.rowCount;
          const inside = other.firstRow + other.rowCount <= span.firstRow + span.rowCount;
          expect(apart || inside).toBe(true);
        }
      });
      // Every top-level Part that has Rows has a span.
      const top = page.partSpans.filter((span) => span.path.length === 2);
      expect(top.length).toBe(document.parts.length);

      // Items read top to bottom in span order.
      let lastY = 0;
      for (const item of page.placedItems) {
        expect(item.y).toBeGreaterThanOrEqual(lastY);
        lastY = item.y;
      }
      expect(page.plainText.split("\n")).toHaveLength(Math.max(1, rows.length));
    }),
    { numRuns: 200 },
  );
});

test("a trailing cut does not add the Cutter a second time", () => {
  const document = { version: 1, parts: [{ name: "blankLine" }, { name: "cut" }] };
  const profile = { paperWidth: 384, dotsPerMm: 8, cutterMm: 5, bandLimit: 256, printHeadWidth: 384, font: { characters: new Set(["a"]), cellWidth: 12, lineHeight: 24 } };
  expect(pageOf(document as never, profile).totalLengthMm).toBe(24 / 8 + 5);
});
