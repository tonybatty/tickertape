import fc from "fast-check";
import { expect, test } from "vitest";
import { assemblePage } from "../../src/layout/page.js";
import { printerProfileArbitrary } from "./arbitraries.js";
import { anyDocumentArbitrary, normalized, rowsOf } from "./layout.helpers.js";

// Feature: receipt-layout, Property 8: Plain_Text mirrors the Page character-for-character

test("Property 8: Plain_Text mirrors the Page character-for-character", () => {
  fc.assert(
    fc.property(anyDocumentArbitrary, printerProfileArbitrary, (document, profile) => {
      const normal = normalized(profile);
      const { rows, spans } = rowsOf(document.parts, normal);
      fc.pre(rows.length > 0);
      const columns = Math.floor(normal.contentWidth / normal.font.cellWidth);
      const lines = assemblePage(rows, spans, normal, []).plainText.split("\n");
      expect(lines).toHaveLength(rows.length);
      rows.forEach((row, index) => {
        const line = Array.from(lines[index]!);
        const textOnly = !row.isCut && row.items.every((item) => item.kind === "text");
        if (!textOnly) {
          expect(line).toEqual([]);
          return;
        }
        expect(line).toHaveLength(columns);
        const expected = Array.from({ length: columns }, () => " ");
        for (const item of row.items) {
          Array.from(item.text ?? "").forEach((c, i) => (expected[Math.floor(item.x / normal.font.cellWidth) + i] = c));
        }
        expect(line).toEqual(expected);
      });
    }),
    { numRuns: 200 },
  );
});
