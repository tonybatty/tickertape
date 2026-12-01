import fc from "fast-check";
import { expect, test } from "vitest";
import { createContext, layoutParts, rootMetrics } from "../../src/layout/parts.js";
import { validateProfile } from "../../src/layout/profile.js";
import type { Part } from "../../src/types.js";
import { printerProfileArbitrary } from "./arbitraries.js";

// Feature: receipt-layout, Property 37: Every cut gets one feed Row and is never removed
// (layout part: Cut_Rows, height and span; the Length_Budget part is checked in task 11)

const textPart = { name: "textLine", text: [{ text: "hi", bold: false }] };

/** A document of cuts at the top level and inside groups nested to depth 3. */
const nested: fc.Arbitrary<{ parts: Record<string, unknown>[]; cuts: number }> = fc
  .array(
    fc.record({
      depth: fc.integer({ min: 0, max: 3 }),
      indent: fc.integer({ min: 0, max: 40 }),
      withText: fc.boolean(),
    }),
    { minLength: 1, maxLength: 6 },
  )
  .map((specs) => ({
    cuts: specs.length,
    parts: specs.map(({ depth, indent, withText }) => {
      let part: Record<string, unknown> = { name: "cut" };
      for (let d = 0; d < depth; d++) {
        part = { name: "group", indent, children: withText ? [textPart, part] : [part] };
      }
      return part;
    }),
  }));

test("Property 37: Every cut gets one feed Row and is never removed", () => {
  fc.assert(
    fc.property(nested, printerProfileArbitrary, ({ parts, cuts }, rawProfile) => {
      const checked = validateProfile(rawProfile);
      if (!checked.ok) throw new Error(checked.message);
      const { profile } = checked;
      const result = layoutParts(parts as unknown as Part[], "parts", rootMetrics(profile), createContext(profile));

      const cutRows = result.rows.flatMap((row, index) => (row.isCut ? [index] : []));
      expect(cutRows).toHaveLength(cuts);
      for (const index of cutRows) {
        const row = result.rows[index]!;
        const height = Math.round(profile.cutterMm * profile.dotsPerMm);
        expect(row.height).toBe(height);
        expect(row.items).toHaveLength(1);
        expect(row.items[0]).toMatchObject({ kind: "cut", x: 0, width: profile.contentWidth, height });
        // One span of one Row for the cut itself.
        expect(result.spans.filter((s) => s.firstRow === index && s.rowCount === 1).length).toBeGreaterThanOrEqual(1);
      }
      // Spans for the cuts come out in document order.
      const cutSpanRows = result.spans.filter((s) => cutRows.includes(s.firstRow) && s.rowCount === 1).map((s) => s.firstRow);
      expect([...new Set(cutSpanRows)]).toEqual(cutRows);
    }),
    { numRuns: 150 },
  );
});
