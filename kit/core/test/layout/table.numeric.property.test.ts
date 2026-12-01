import fc from "fast-check";
import { expect, test } from "vitest";
import { TRUNCATION_MARKER } from "../../src/layout/truncate.js";
import { printerProfileArbitrary } from "./arbitraries.js";
import { layTable, normalize, rowText, run } from "./table.helpers.js";

// Feature: receipt-layout, Property 12: Numeric values are never split, and never shortened without a mark

const numberArbitrary = fc
  .tuple(fc.integer({ min: 1, max: 9 }), fc.array(fc.constantFrom(..."0123456789.,"), { minLength: 0, maxLength: 70 }))
  .map(([lead, rest]) => `${lead}${rest.join("")}`);

test("Property 12: Numeric values are never split, and never shortened without a mark", () => {
  fc.assert(
    fc.property(
      numberArbitrary,
      fc.integer({ min: 1, max: 12 }),
      fc.integer({ min: 0, max: 99 }),
      printerProfileArbitrary,
      (value, nameMin, namePriority, raw) => {
        const profile = normalize(raw);
        const cell = profile.font.cellWidth;
        const columns = Math.floor(profile.contentWidth / cell);
        const table = {
          name: "table",
          columns: [{ priority: namePriority, minWidth: nameMin }, { priority: 100 }],
          rows: [[run("item"), run(value)]],
        };
        const { rows, notes } = layTable(table, profile);
        const text = rows.map((r) => rowText(r, cell)).join("\n");
        const overflow = notes.filter((n) => n.kind === "truncated" && n["truncation"] === "overflow");
        const dropped = notes.filter((n) => n.kind === "column-dropped");

        const lines = rows.map((r) => rowText(r, cell).trimEnd());
        // The number sits on one Row: it is never wrapped.
        expect(lines.filter((l) => /[\d\u2026]/.test(l))).toHaveLength(1);
        if (value.length <= columns) {
          // The number is whole, and its column was widened or the name column dropped to keep it so.
          expect(overflow).toHaveLength(0);
          expect(lines.some((l) => l.endsWith(value))).toBe(true);
        } else {
          // Nothing else could give room: the name column went first, then the cut.
          expect(dropped.map((n) => n["index"])).toEqual([0]);
          expect(overflow).toHaveLength(1);
          expect(rows).toHaveLength(1);
          expect(text.trim()).toBe(value.slice(0, columns - 1) + TRUNCATION_MARKER);
          expect(overflow[0]!["removedCount"]).toBe(value.length - (columns - 1));
        }
        // Never wider than the paper edge.
        for (const row of rows) for (const item of row.items) expect(item.x + item.width).toBeLessThanOrEqual(profile.contentWidth);
      },
    ),
    { numRuns: 200 },
  );
});
