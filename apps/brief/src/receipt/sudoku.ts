import { dayNumber } from "./date.js";
import type { DateKey } from "./types.js";

// A seeded sudoku for every date. The seed comes from the date, never from the clock or a random source.

export type Grid = readonly number[];
export interface SudokuPuzzle {
  givens: Grid;
  solution: Grid;
}

/** mulberry32: a 32-bit generator that returns numbers in [0, 1). */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const box = (r: number, c: number): number => Math.floor(r / 3) * 3 + Math.floor(c / 3);

/** Counts solutions up to `limit`, by backtracking over bitmasks, filling the square with fewest candidates first. */
export function countSolutions(grid: Grid, limit: number): number {
  const cells = [...grid];
  const rows = new Array<number>(9).fill(0);
  const cols = new Array<number>(9).fill(0);
  const boxes = new Array<number>(9).fill(0);
  for (let i = 0; i < 81; i++) {
    const v = cells[i]!;
    if (v === 0) continue;
    const bit = 1 << v;
    const r = Math.floor(i / 9);
    const c = i % 9;
    const b = box(r, c);
    if (rows[r]! & bit || cols[c]! & bit || boxes[b]! & bit) return 0;
    rows[r]! |= bit;
    cols[c]! |= bit;
    boxes[b]! |= bit;
  }
  let found = 0;
  const solve = (): void => {
    if (found >= limit) return;
    let best = -1;
    let bestMask = 0;
    let bestCount = 10;
    for (let i = 0; i < 81; i++) {
      if (cells[i] !== 0) continue;
      const r = Math.floor(i / 9);
      const c = i % 9;
      const mask = ~(rows[r]! | cols[c]! | boxes[box(r, c)]!) & 0x3fe;
      let count = 0;
      for (let m = mask; m !== 0; m &= m - 1) count++;
      if (count < bestCount) {
        best = i;
        bestMask = mask;
        bestCount = count;
        if (count <= 1) break;
      }
    }
    if (best === -1) {
      found++;
      return;
    }
    if (bestCount === 0) return;
    const r = Math.floor(best / 9);
    const c = best % 9;
    const b = box(r, c);
    for (let v = 1; v <= 9; v++) {
      const bit = 1 << v;
      if (!(bestMask & bit)) continue;
      cells[best] = v;
      rows[r]! |= bit;
      cols[c]! |= bit;
      boxes[b]! |= bit;
      solve();
      rows[r]! &= ~bit;
      cols[c]! &= ~bit;
      boxes[b]! &= ~bit;
      cells[best] = 0;
      if (found >= limit) return;
    }
  };
  solve();
  return Math.min(found, limit);
}

function shuffle<T>(list: T[], random: () => number): T[] {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [list[i], list[j]] = [list[j]!, list[i]!];
  }
  return list;
}

/** A permutation of 0..8 that keeps the three bands of three. */
function bandOrder(random: () => number): number[] {
  const out: number[] = [];
  for (const band of shuffle([0, 1, 2], random)) for (const row of shuffle([0, 1, 2], random)) out.push(band * 3 + row);
  return out;
}

export const MIN_GIVENS = 32;
// The last few answers, because each paper asks for today's and yesterday's puzzle.
const cache = new Map<DateKey, SudokuPuzzle>();

export function puzzleFor(date: DateKey): SudokuPuzzle {
  const held = cache.get(date);
  if (held !== undefined) return held;
  const random = seededRandom((Math.imul(dayNumber(date), 2654435761) + 1013904223) >>> 0);
  const digits = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9], random);
  const rowOrder = bandOrder(random);
  const colOrder = bandOrder(random);
  const transpose = random() < 0.5;
  const base = (r: number, c: number): number => ((3 * (r % 3) + Math.floor(r / 3) + c) % 9) + 1;
  const solution: number[] = [];
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      const [rr, cc] = transpose ? [colOrder[c]!, rowOrder[r]!] : [rowOrder[r]!, colOrder[c]!];
      solution.push(digits[base(rr, cc) - 1]!);
    }
  }
  const givens = [...solution];
  let left = 81;
  for (const i of shuffle([...Array(81).keys()], random)) {
    if (left <= MIN_GIVENS) break;
    const keep = givens[i]!;
    givens[i] = 0;
    if (countSolutions(givens, 2) === 1) left--;
    else givens[i] = keep;
  }
  if (countSolutions(givens, 2) !== 1) throw new Error(`The sudoku for ${date} has more than one solution.`);
  const puzzle = { givens, solution };
  if (cache.size >= 4) cache.delete(cache.keys().next().value!);
  cache.set(date, puzzle);
  return puzzle;
}
