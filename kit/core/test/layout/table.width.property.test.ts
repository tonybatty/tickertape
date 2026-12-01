import fc from "fast-check";
import { expect, test } from "vitest";
import { printerProfileArbitrary, tableArbitrary } from "./arbitraries.js";
import { layTable, normalize } from "./table.helpers.js";

// Feature: receipt-layout, Property 9: Table rows always fill the available width

test("Property 9: Table rows always fill the available width", () => {
  fc.assert(
    fc.property(tableArbitrary, printerProfileArbitrary, (table, raw) => {
      const profile = normalize(raw);
      const cell = profile.font.cellWidth;
      const indentDots = Math.min(
        ((table as { indent?: number }).indent ?? 0) * cell,
        Math.max(0, profile.contentWidth - cell),
      );
      const available = profile.contentWidth - indentDots;
      const columns = Math.floor(available / cell);

      const { rows } = layTable(table, profile);
      expect(rows.length).toBeGreaterThan(0);
      for (const row of rows) {
        const items = [...row.items].sort((a, b) => a.x - b.x);
        expect(items.length).toBeGreaterThan(0);
        expect(items[0]!.x).toBe(indentDots);
        let edge = indentDots;
        for (const item of items) {
          expect(item.x).toBe(edge); // no gap, no overlap
          edge += item.width;
        }
        expect(edge - indentDots).toBe(columns * cell);
        expect(edge).toBeLessThanOrEqual(indentDots + available);
      }
    }),
    { numRuns: 200 },
  );
});
