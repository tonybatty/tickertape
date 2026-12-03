import { PROFILE_80MM, blit, createBitmap, fillRect, pngDriver, typeBitmap, validateDeviceProfile, type Bitmap, type ImageData } from "@tickertape/core";
import type { Grid, SudokuPuzzle } from "./sudoku.js";

// The sudoku as a black and white picture, drawn at the exact dot width it prints at, so the kit never
// resamples it and reads it as line art.

export interface GridGeometry {
  cell: number;
  thin: number;
  thick: number;
  /** The left (and top) edge of each square. */
  starts: number[];
  size: number;
}

export function geometry(cell: number, thin: number, thick: number): GridGeometry {
  const starts: number[] = [];
  let x = 0;
  for (let i = 0; i <= 9; i++) {
    x += i % 3 === 0 ? thick : thin;
    if (i < 9) {
      starts.push(x);
      x += cell;
    }
  }
  return { cell, thin, thick, starts, size: x };
}

/** Square size for the puzzle: 48 dots where there is room, else the largest that fits. */
export const sudokuCell = (contentWidth: number): number => Math.min(48, Math.floor((contentWidth - 18) / 9));

function drawLines(b: Bitmap, g: GridGeometry): void {
  let x = 0;
  for (let i = 0; i <= 9; i++) {
    const w = i % 3 === 0 ? g.thick : g.thin;
    fillRect(b, x, 0, w, g.size, true);
    fillRect(b, 0, x, g.size, w, true);
    x += w + (i < 9 ? g.cell : 0);
  }
}

/** Yesterday's answers are 11 to 12 dots tall, below the 12 dot line where the fine headline face breaks up, so they use the sturdy face too. */
const SOLUTION_DIGIT_SIZE = 14;

/** The sturdy face's capitals are about 0.83 of its size. A digit leaves at least this much paper to the grid lines. */
const DIGIT_CLEAR = 6;

/** The size of the sturdy digit that fits a square with DIGIT_CLEAR of paper above and below. */
export const digitSize = (cell: number): number => Math.floor((cell - 2 * DIGIT_CLEAR) / 0.83);

function drawGrid(grid: Grid, g: GridGeometry, size: number): Bitmap {
  const b = createBitmap(g.size, g.size);
  drawLines(b, g);
  for (let i = 0; i < 81; i++) {
    const v = grid[i]!;
    if (v === 0) continue;
    const made = typeBitmap("headline-sturdy", String(v), { size });
    if (!made.ok) continue;
    blit(b, made.bitmap, g.starts[i % 9]! + Math.floor((g.cell - made.bitmap.width) / 2), g.starts[Math.floor(i / 9)]! + Math.floor((g.cell - made.bitmap.height) / 2));
  }
  return b;
}

export function drawSudoku(puzzle: SudokuPuzzle, contentWidth: number): { bitmap: Bitmap; cell: number; geometry: GridGeometry } {
  const cell = sudokuCell(contentWidth);
  const g = geometry(cell, 1, 3);
  return { bitmap: drawGrid(puzzle.givens, g, digitSize(cell)), cell, geometry: g };
}

export const SOLUTION_GEOMETRY = geometry(18, 1, 2);

export function drawSolution(solution: Grid, _contentWidth: number): { bitmap: Bitmap; geometry: GridGeometry } {
  return { bitmap: drawGrid(solution, SOLUTION_GEOMETRY, SOLUTION_DIGIT_SIZE), geometry: SOLUTION_GEOMETRY };
}

const DEVICE = (() => {
  const checked = validateDeviceProfile(PROFILE_80MM);
  if (!checked.ok) throw new Error("PROFILE_80MM did not validate.");
  return checked.profile;
})();

function base64(bytes: Uint8Array): string {
  let text = "";
  for (let i = 0; i < bytes.length; i += 8192) text += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(text);
}

export function toImageData(bitmap: Bitmap): ImageData {
  const encoded = pngDriver.encode({ receipts: [bitmap] }, DEVICE);
  if (!encoded.ok) throw new Error("The sudoku picture could not be written as a PNG.");
  const bytes = encoded.outputs[0]!;
  return { data: base64(bytes), width: bitmap.width, height: bitmap.height, byteSize: bytes.length };
}
