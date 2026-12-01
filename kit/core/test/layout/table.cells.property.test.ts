import fc from "fast-check";
import { expect, test } from "vitest";
import { printerProfileArbitrary } from "./arbitraries.js";
import { layTable, normalize, rowText, run } from "./table.helpers.js";

// Feature: receipt-layout, Property 22: Extra and missing table cells are handled without data loss elsewhere

const shape = fc.record({
  columns: fc.integer({ min: 1, max: 4 }),
  rowLengths: fc.array(fc.integer({ min: 1, max: 7 }), { minLength: 1, maxLength: 4 }),
  footerLengths: fc.array(fc.integer({ min: 1, max: 7 }), { minLength: 0, maxLength: 2 }),
});

test("Property 22: Extra and missing table cells are handled without data loss elsewhere", () => {
  fc.assert(
    fc.property(shape, printerProfileArbitrary, ({ columns, rowLengths, footerLengths }, raw) => {
      const profile = normalize(raw);
      // Real cells say "ok"; any cell past the column count says "##".
      const makeRow = (length: number) => Array.from({ length }, (_c, i) => run(i < columns ? "ok" : "##"));
      const table = {
        name: "table",
        columns: Array.from({ length: columns }, () => ({ minWidth: 1 })),
        rows: rowLengths.map(makeRow),
        footerRows: footerLengths.map(makeRow),
      };
      const { rows, notes } = layTable(table, profile);

      const expected = [
        ...rowLengths.map((n, i) => ({ section: "rows", i, n })),
        ...footerLengths.map((n, i) => ({ section: "footerRows", i, n })),
      ]
        .filter(({ n }) => n > columns)
        .map(({ section, i, n }) => ({ path: ["parts", 0, section, i], count: n - columns }));
      const actual = notes
        .filter((n) => n.kind === "extra-cells")
        .map((n) => ({ path: n.path, count: n["count"] }));
      expect(actual).toEqual(expected);

      // Extra cells are not drawn, and short Rows add no note of any other kind.
      for (const row of rows) expect(rowText(row, profile.font.cellWidth)).not.toContain("#");
      expect(notes.filter((n) => n.kind !== "extra-cells" && n.kind !== "column-dropped" && n.kind !== "truncated")).toEqual([]);
    }),
    { numRuns: 200 },
  );
});
