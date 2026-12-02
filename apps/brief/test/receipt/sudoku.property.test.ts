// Feature: morning-paper, Property 15: Every date has a puzzle with exactly one solution
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { addDays, dayNumber } from "../../src/receipt/date.js";
import { countSolutions, puzzleFor, type Grid } from "../../src/receipt/sudoku.js";

function validSolution(g: Grid): boolean {
  for (let k = 0; k < 9; k++) {
    const row = new Set<number>();
    const col = new Set<number>();
    const box = new Set<number>();
    for (let j = 0; j < 9; j++) {
      row.add(g[k * 9 + j]!);
      col.add(g[j * 9 + k]!);
      box.add(g[(Math.floor(k / 3) * 3 + Math.floor(j / 3)) * 9 + (k % 3) * 3 + (j % 3)]!);
    }
    for (const s of [row, col, box]) if (s.size !== 9 || [...s].some((v) => v < 1 || v > 9)) return false;
  }
  return true;
}

function check(date: string): void {
  const { givens, solution } = puzzleFor(date);
  expect(validSolution(solution), date).toBe(true);
  let count = 0;
  for (let i = 0; i < 81; i++) {
    if (givens[i] !== 0) {
      count++;
      expect(givens[i], date).toBe(solution[i]);
    }
  }
  expect(count, date).toBeGreaterThanOrEqual(32);
  expect(count, date).toBeLessThanOrEqual(40);
  expect(countSolutions(givens, 2), date).toBe(1);
}

export let measuredMs = 0;

describe("Property 15: Every date has a puzzle with exactly one solution", () => {
  it(
    "holds for every date of 2026 and 2027",
    () => {
      const start = performance.now();
      const days = dayNumber("2027-12-31") - dayNumber("2026-01-01");
      for (let n = 0; n <= days; n++) {
        const date = addDays("2026-01-01", n);
        check(date);
        if (performance.now() - start > 100_000) throw new Error(`puzzleFor is too slow: passed 100 seconds at ${date}.`);
      }
      measuredMs = (performance.now() - start) / (days + 1);
    },
    120_000,
  );

  it("holds for random dates from 2000 to 2100, and is the same for the same date", () => {
    fc.assert(
      fc.property(fc.integer({ min: dayNumber("2000-01-01"), max: dayNumber("2100-12-31") }), (n) => {
        const date = addDays("1970-01-01", n);
        check(date);
        expect(puzzleFor(date)).toEqual(puzzleFor(date));
      }),
      { numRuns: 100, interruptAfterTimeLimit: 15000, markInterruptAsFailure: true },
    );
  });
});
