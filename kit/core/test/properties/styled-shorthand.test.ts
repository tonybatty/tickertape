import fc from "fast-check";
import { expect, test } from "vitest";
import { createBuilder } from "../../src/builder.js";

// Feature: receipt-document, Property 13: Plain-string Styled_Text shorthand equals a single unbolded run
// Validates: Requirements 11.7, 13.13

const builder = createBuilder();
const text = fc.string({ minLength: 1, maxLength: 40 });

function parts(...results: ({ ok: boolean; part?: unknown })[]): unknown[] {
  return results.map((r) => (r.ok ? r.part : "failed"));
}

test("Property 13: Plain-string Styled_Text shorthand equals a single unbolded run", () => {
  fc.assert(
    fc.property(text, (s) => {
      const run = [{ text: s, bold: false }];
      const [fromString, fromRun] = parts(builder.textLine({ text: s }), builder.textLine({ text: run }));
      expect(fromString).not.toBe("failed");
      expect(fromString).toEqual(fromRun);
    }),
    { numRuns: 200 },
  );
});

test("Property 13: the shorthand also holds for listItem text", () => {
  fc.assert(
    fc.property(text, (s) => {
      const [fromString, fromRun] = parts(
        builder.listItem({ text: s }),
        builder.listItem({ text: [{ text: s, bold: false }] }),
      );
      expect(fromString).not.toBe("failed");
      expect(fromString).toEqual(fromRun);
    }),
    { numRuns: 100 },
  );
});

test("Property 13: the shorthand also holds for table cells in every row group", () => {
  fc.assert(
    fc.property(fc.array(text, { minLength: 1, maxLength: 3 }), (cells) => {
      const asRuns = (list: string[]) => [list.map((c) => [{ text: c, bold: false }])];
      const columns = cells.map(() => ({}));
      const [fromString, fromRun] = parts(
        builder.table({ columns, rows: [cells], headerRows: [cells], footerRows: [[...cells.slice(0, 1)]] }),
        builder.table({ columns, rows: asRuns(cells), headerRows: asRuns(cells), footerRows: asRuns(cells.slice(0, 1)) }),
      );
      expect(fromString).not.toBe("failed");
      expect(fromString).toEqual(fromRun);
    }),
    { numRuns: 100 },
  );
});
