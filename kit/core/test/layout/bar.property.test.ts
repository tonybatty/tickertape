import fc from "fast-check";
import { expect, test } from "vitest";
import { layoutParts, createContext, rootMetrics } from "../../src/layout/parts.js";
import { validateProfile } from "../../src/layout/profile.js";
import type { Part } from "../../src/types.js";
import { barRunArbitrary, printerProfileArbitrary } from "./arbitraries.js";

// Feature: receipt-layout, Property 38: Bars are scaled against their Bar_Run

test("Property 38: Bars are scaled against their Bar_Run", () => {
  fc.assert(
    fc.property(barRunArbitrary, printerProfileArbitrary, (run, rawProfile) => {
      const checked = validateProfile(rawProfile);
      if (!checked.ok) throw new Error(checked.message);
      const profile = checked.profile;
      const cell = profile.font.cellWidth;
      const indentDots = Math.min(
        ((run[0] as { indent?: number }).indent ?? 0) * cell,
        Math.max(0, profile.contentWidth - cell),
      );
      const width = profile.contentWidth - indentDots;
      const left = indentDots;

      const result = layoutParts(run as unknown as Part[], "parts", rootMetrics(profile), createContext(profile));
      expect(result.rows).toHaveLength(run.length);
      expect(result.spans).toHaveLength(run.length);

      const values = run.map((bar) => bar["value"] as number);
      const hasNegative = values.some((v) => v < 0);
      const maxAbs = Math.max(...values.map(Math.abs));
      const span = hasNegative ? Math.floor(width / 2) : width;
      const axis = left + (hasNegative ? Math.floor(width / 2) : 0);

      result.rows.forEach((row, i) => {
        expect(row.height).toBe(profile.font.lineHeight);
        expect(row.items).toHaveLength(1);
        const item = row.items[0]!;
        const value = values[i]!;
        expect(item.kind).toBe("bar");
        expect(item.value).toBe(value);
        // Inside the Available_Width.
        expect(item.x).toBeGreaterThanOrEqual(left);
        expect(item.x + item.width).toBeLessThanOrEqual(left + width);
        expect(Number.isInteger(item.x) && Number.isInteger(item.width)).toBe(true);
        // Direction from the zero axis.
        if (value < 0) expect(item.x + item.width).toBe(axis);
        else expect(item.x).toBe(axis);
        // Length.
        if (value === 0 || maxAbs === 0) {
          expect(item.width).toBe(0);
        } else {
          expect(item.width).toBe(Math.max(1, Math.round((Math.abs(value) / maxAbs) * span)));
          if (Math.abs(value) === maxAbs) expect(item.width).toBe(span);
        }
        expect(result.spans[i]).toEqual({ path: ["parts", i], firstRow: i, rowCount: 1 });
      });
    }),
    { numRuns: 200 },
  );
});

test("a bar run of zeros has zero-length bars and keeps its Rows and spans", () => {
  const checked = validateProfile({
    paperWidth: 384,
    dotsPerMm: 8,
    cutterMm: 5,
    bandLimit: 100,
    printHeadWidth: 384,
    font: { characters: new Set(["a"]), cellWidth: 12, lineHeight: 24 },
  });
  if (!checked.ok) throw new Error(checked.message);
  const parts = [{ name: "bar", value: 0 }, { name: "bar", value: 0 }] as unknown as Part[];
  const result = layoutParts(parts, "parts", rootMetrics(checked.profile), createContext(checked.profile));
  expect(result.rows.map((r) => r.items[0]!.width)).toEqual([0, 0]);
  expect(result.spans).toHaveLength(2);
});
