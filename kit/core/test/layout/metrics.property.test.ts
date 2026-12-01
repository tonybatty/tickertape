import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { limitIndent, metrics, narrow } from "../../src/layout/metrics.js";
import { fontArbitrary } from "./arbitraries.js";

// Feature: receipt-layout, Property 6: Columns formula

describe("Property 6: Columns formula", () => {
  it("columns is floor(availableWidth / cellWidth)", () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 700 }), fontArbitrary, (width, font) => {
        const m = metrics(width, font);
        expect(m.columns).toBe(Math.floor(width / font.cellWidth));
        expect(m.availableWidth).toBe(width);
        // The leftover dots hold no cell.
        expect(width - m.columns * font.cellWidth).toBeLessThan(font.cellWidth);
      }),
      { numRuns: 100 },
    );
  });

  it("narrow applies the same formula and clamps at 0", () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 700 }),
        fc.integer({ min: 0, max: 900 }),
        fontArbitrary,
        (width, reserve, font) => {
          const n = narrow(metrics(width, font), font, reserve);
          expect(n.availableWidth).toBe(Math.max(0, width - reserve));
          expect(n.columns).toBe(Math.floor(n.availableWidth / font.cellWidth));
        },
      ),
      { numRuns: 100 },
    );
  });

  it("limitIndent keeps one cell and reports a truncated note, including an indent larger than the width", () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 700 }),
        fc.integer({ min: 0, max: 2000 }),
        fontArbitrary,
        fc.array(fc.oneof(fc.string(), fc.nat(5)), { maxLength: 3 }),
        (width, indent, font, path) => {
          const parent = metrics(Math.max(width, font.cellWidth), font);
          const result = limitIndent(parent, font, indent, path);
          const after = narrow(parent, font, result.indent);
          expect(after.columns).toBeGreaterThanOrEqual(1);
          if (indent <= parent.availableWidth - font.cellWidth) {
            expect(result.indent).toBe(indent);
            expect(result.note).toBeUndefined();
          } else {
            expect(result.indent).toBe(parent.availableWidth - font.cellWidth);
            expect(result.note).toMatchObject({ kind: "truncated", truncation: "indent", path });
          }
        },
      ),
      { numRuns: 100 },
    );
  });
});
