import fc from "fast-check";
import { expect, test } from "vitest";
import { PAPER_WIDTHS } from "./arbitraries.js";
import { imagePart, layOne, normalize } from "./media.helpers.js";

// Feature: receipt-layout, Property 32: An image's height follows its placed width

const profileAt = (paperWidth: number, dotsPerMm: number) =>
  normalize({
    paperWidth,
    dotsPerMm,
    cutterMm: 5,
    // Above any image height here, so one Row holds the whole image.
    bandLimit: 1_000_000_000,
    printHeadWidth: paperWidth,
    font: { characters: new Set(["a"]), cellWidth: 12, lineHeight: 24 },
  });

test("Property 32: An image's height follows its placed width", () => {
  fc.assert(
    fc.property(
      fc.record({
        width: fc.integer({ min: 1, max: 1200 }),
        height: fc.integer({ min: 1, max: 1200 }),
        fill: fc.option(fc.boolean(), { nil: undefined }),
        widthMm: fc.option(fc.integer({ min: 1, max: 200 }), { nil: undefined }),
      }),
      fc.constantFrom(8, 12),
      fc.integer({ min: 0, max: 2 }),
      fc.integer({ min: 0, max: 2 }),
      (spec, dotsPerMm, i, j) => {
        const [lo, hi] = [Math.min(i, j), Math.max(i, j)];
        const extra = {
          ...(spec.fill === undefined ? {} : { fill: spec.fill }),
          ...(spec.widthMm === undefined ? {} : { widthMm: spec.widthMm }),
        };
        const part = imagePart(spec.width, spec.height, extra);
        const at = (index: number) => {
          const result = layOne(part, profileAt(PAPER_WIDTHS[index]!, dotsPerMm));
          const item = result.rows[0]!.items[0]!;
          const scaled = result.notes.some((n) => n.kind === "image-scaled");
          return { item, scaled, filled: spec.fill === true };
        };
        const unscaledWidth =
          spec.widthMm !== undefined ? Math.max(1, Math.round(spec.widthMm * dotsPerMm)) : spec.width;
        const a = at(lo);
        const b = at(hi);
        for (const r of [a, b]) {
          expect(r.item.height).toBe(Math.max(1, Math.round((r.item.width * spec.height) / spec.width)));
        }
        if (!a.scaled && !a.filled) {
          expect(b.item.width).toBe(a.item.width);
          expect(b.item.height).toBe(a.item.height);
        } else {
          expect(b.item.height).toBeGreaterThanOrEqual(a.item.height);
        }
        if (spec.fill !== true) {
          const unscaledHeight = Math.max(1, Math.round((unscaledWidth * spec.height) / spec.width));
          expect(b.item.height).toBeLessThanOrEqual(unscaledHeight);
        }
      },
    ),
    { numRuns: 300 },
  );
});
