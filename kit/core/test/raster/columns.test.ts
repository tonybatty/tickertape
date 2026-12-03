import fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  COLUMN_GUTTER,
  MIN_COLUMN_CHARS,
  balancedSplit,
  charsPerColumn,
  columnPages,
  columnWidth,
  columnsFit,
  createBitmap,
  getDot,
  joinColumns,
  setDot,
} from "../../src/index.js";

type Unit = { id: number; height: number; gap?: boolean };

const unitsArb = fc
  .array(fc.record({ height: fc.integer({ min: 1, max: 90 }), gap: fc.boolean() }), { minLength: 0, maxLength: 60 })
  .map((list): Unit[] => list.map((u, id) => ({ id, ...u })));

const heightOf = (units: readonly Unit[]): number => {
  let from = 0;
  let to = units.length;
  while (from < to && units[from]!.gap) from += 1;
  while (to > from && units[to - 1]!.gap) to -= 1;
  return units.slice(from, to).reduce((s, u) => s + u.height, 0);
};
const columnHeights = (units: readonly Unit[], k: number): number => Math.max(heightOf(units.slice(0, k)), heightOf(units.slice(k)));

describe("columns", () => {
  // Property 1: Balanced split. Validates: Requirement 1.3
  it("Property 1: balancedSplit gives the lowest higher column", () => {
    fc.assert(
      fc.property(unitsArb, (units) => {
        const k = balancedSplit(units);
        expect(k).toBeGreaterThanOrEqual(0);
        expect(k).toBeLessThanOrEqual(units.length);
        const best = columnHeights(units, k);
        for (let other = 0; other <= units.length; other += 1) expect(best).toBeLessThanOrEqual(columnHeights(units, other));
      }),
    );
  });

  // Property 2: Order and completeness. Validates: Requirements 1.4, 1.5, 7.1
  it("Property 2: columnPages keeps every unit that is not a gap at an edge, in order", () => {
    fc.assert(
      fc.property(unitsArb, fc.integer({ min: 40, max: 600 }), (units, capacity) => {
        const pages = columnPages(units, () => capacity);
        const kept = pages.flatMap((p) => [...p.left, ...p.right]);
        const solid = units.filter((u) => !u.gap).map((u) => u.id);
        expect(kept.filter((u) => !u.gap).map((u) => u.id)).toEqual(solid);
        const ids = kept.map((u) => u.id);
        expect(ids).toEqual([...ids].sort((a, b) => a - b));
        for (const page of pages) {
          for (const column of [page.left, page.right]) {
            if (column.length > 0) {
              expect(column[0]!.gap).not.toBe(true);
              expect(column[column.length - 1]!.gap).not.toBe(true);
            }
          }
        }
      }),
    );
  });

  // Property 3: Page capacity. Validates: Requirement 3.2
  it("Property 3: a page is no taller than its capacity, unless it holds one unit", () => {
    fc.assert(
      fc.property(unitsArb, fc.integer({ min: 40, max: 600 }), (units, capacity) => {
        for (const page of columnPages(units, () => capacity)) {
          const all = [...page.left, ...page.right];
          expect(heightOf(all) <= capacity || all.filter((u) => !u.gap).length === 1).toBe(true);
        }
      }),
    );
  });

  // Property 5 (kit part): with lines of one height and gaps of one height, as the apps set them, the two columns of a
  // page differ by at most a line plus a gap. Validates: Requirement 1.3
  it("Property 5: a page's two columns differ by at most a line plus a gap", () => {
    fc.assert(
      fc.property(fc.array(fc.integer({ min: 1, max: 12 }), { minLength: 1, maxLength: 12 }), (paragraphs) => {
        const line = 26;
        const gapHeight = 13;
        const units: Unit[] = [];
        paragraphs.forEach((n, p) => {
          if (p > 0) units.push({ id: units.length, height: gapHeight, gap: true });
          for (let i = 0; i < n; i += 1) units.push({ id: units.length, height: line });
        });
        for (const page of columnPages(units, () => 100000)) {
          expect(Math.abs(heightOf(page.left) - heightOf(page.right))).toBeLessThanOrEqual(line + gapHeight);
        }
      }),
    );
  });

  // Property 8: Legibility. Validates: Requirements 4.1, 4.3
  it("Property 8: the story column widths hold 28 characters, and a narrow width does not", () => {
    expect(MIN_COLUMN_CHARS).toBe(28);
    expect(columnWidth(544)).toBe((544 - COLUMN_GUTTER) / 2);
    expect(charsPerColumn("serif", 20, columnWidth(544))).toBeGreaterThanOrEqual(28);
    expect(columnsFit("serif", 20, 544)).toBe(true);
    expect(charsPerColumn("serif", 19, columnWidth(552))).toBeGreaterThanOrEqual(28);
    expect(columnsFit("serif", 19, 552)).toBe(true);
    expect(columnsFit("serif", 20, 352)).toBe(false);
    expect(columnsFit("serif", 40, 544)).toBe(false);
  });

  it("joinColumns puts the columns side by side with one rule in the gutter", () => {
    const left = createBitmap(columnWidth(200), 10);
    const right = createBitmap(columnWidth(200), 6);
    setDot(left, 0, 0, true);
    setDot(right, 0, 5, true);
    const joined = joinColumns(left, right, 200);
    expect(joined.width).toBe(200);
    expect(joined.height).toBe(10);
    expect(getDot(joined, 0, 0)).toBe(1);
    expect(getDot(joined, 200 - columnWidth(200), 5)).toBe(1);
    const rule = Math.floor((columnWidth(200) + (200 - 2 * columnWidth(200)) / 2));
    expect(getDot(joined, rule, 0)).toBe(1);
    expect(getDot(joined, rule, 9)).toBe(1);
  });
});
