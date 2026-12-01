import fc from "fast-check";
import { expect, test } from "vitest";
import { printerProfileArbitrary } from "./arbitraries.js";
import { layTable, normalize, rowText, run } from "./table.helpers.js";

// Feature: receipt-layout, Property 10: Column dropping follows Priority order and preserves remaining order

const tableOfWords = fc
  .integer({ min: 1, max: 8 })
  .chain((count) =>
    fc.record({
      columns: fc.array(
        fc.record({
          priority: fc.option(fc.integer({ min: 0, max: 5 }), { nil: undefined }),
          minWidth: fc.option(fc.integer({ min: 1, max: 40 }), { nil: undefined }),
        }),
        { minLength: count, maxLength: count },
      ),
    }),
  )
  .map(({ columns }) => ({
    name: "table",
    columns: columns.map((c) => ({
      ...(c.priority === undefined ? {} : { priority: c.priority }),
      ...(c.minWidth === undefined ? {} : { minWidth: c.minWidth }),
    })),
    // Cell k holds the letter of its column, twice, so it is never a number and a fragment names its column.
    headerRows: [columns.map((_c, k) => run("ABCDEFGH"[k]!.repeat(2)))],
    rows: [columns.map((_c, k) => run("ABCDEFGH"[k]!.repeat(2), k % 2 === 0))],
  }));

test("Property 10: Column dropping follows Priority order and preserves remaining order", () => {
  fc.assert(
    fc.property(tableOfWords, printerProfileArbitrary, (table, raw) => {
      const profile = normalize(raw);
      const columns = Math.floor(profile.contentWidth / profile.font.cellWidth);
      const defs = table.columns as { priority?: number; minWidth?: number }[];
      const min = (i: number) => defs[i]!.minWidth ?? 1;

      // Reference model of the drop order.
      let kept = defs.map((_d, i) => i);
      const expected: number[] = [];
      while (kept.length > 1 && kept.reduce((a, i) => a + min(i), 0) + (kept.length - 1) > columns) {
        const victim = kept.reduce((best, i) => {
          const pi = defs[i]!.priority ?? 50;
          const pb = defs[best]!.priority ?? 50;
          return pi < pb || (pi === pb && i > best) ? i : best;
        });
        expected.push(victim);
        kept = kept.filter((i) => i !== victim);
      }

      const { rows, notes } = layTable(table, profile);
      const dropped = notes.filter((n) => n.kind === "column-dropped");
      expect(dropped.map((n) => n["index"])).toEqual(expected);
      for (const note of dropped) expect(note.path).toEqual(["parts", 0]);

      // Every Row, header included, holds only surviving columns, in their original order.
      for (const row of rows) {
        const present = [...rowText(row, profile.font.cellWidth)]
          .filter((ch) => /[A-H]/.test(ch))
          .map((ch) => "ABCDEFGH".indexOf(ch));
        for (const index of present) expect(kept).toContain(index);
        expect([...present].sort((x, y) => x - y)).toEqual(present);
      }
    }),
    { numRuns: 200 },
  );
});
