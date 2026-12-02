import { describe, expect, it } from "vitest";
import { countSolutions, puzzleFor, seededRandom } from "../../src/receipt/sudoku.js";

// A known 17-given puzzle with one solution (Gordon Royle's list of minimal puzzles).
const SEVENTEEN = "000000010400000000020000000000050407008000300001090000300400200050100000000806000".split("").map(Number);

describe("sudoku", () => {
  it("counts solutions", () => {
    expect(countSolutions(new Array(81).fill(0), 2)).toBe(2);
    expect(countSolutions(SEVENTEEN, 2)).toBe(1);
    const clash = new Array(81).fill(0);
    clash[0] = 5;
    clash[1] = 5;
    expect(countSolutions(clash, 2)).toBe(0);
  });

  it("gives the same numbers for the same seed", () => {
    const a = seededRandom(1);
    const b = seededRandom(1);
    const first = Array.from({ length: 5 }, () => a());
    expect(Array.from({ length: 5 }, () => b())).toEqual(first);
    for (const v of first) expect(v >= 0 && v < 1).toBe(true);
  });

  it("gives neighbouring dates different puzzles, and is quick", () => {
    expect(puzzleFor("2026-12-01").givens).not.toEqual(puzzleFor("2026-12-02").givens);
    const start = performance.now();
    puzzleFor("2031-05-17");
    const ms = performance.now() - start;
    // Task 19.2: one call must take under 200 ms.
    expect(ms).toBeLessThan(200);
  });
});
