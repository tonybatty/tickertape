import { getDot, type Bitmap } from "../../src/raster/bitmap.js";

/**
 * Finds a band of near-solid black: `rows` dots tall and at least `length` dots long, where
 * every column of the band has more than `fraction` of its dots inked. A run shorter than
 * `length` is not a band, so a 156 dot bar passes a 160 dot limit.
 */
export function findInkBand(
  bitmap: Bitmap,
  length: number,
  rows: number,
  fraction: number,
): { x: number; y: number } | undefined {
  const { width, height } = bitmap;
  if (height < rows) return undefined;
  const counts = new Array<number>(width).fill(0);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      counts[x]! += getDot(bitmap, x, y);
      if (y >= rows) counts[x]! -= getDot(bitmap, x, y - rows);
    }
    if (y < rows - 1) continue;
    let runStart = -1;
    for (let x = 0; x <= width; x++) {
      const dark = x < width && counts[x]! > fraction * rows;
      if (dark && runStart < 0) runStart = x;
      if (!dark && runStart >= 0) {
        if (x - runStart >= length) return { x: runStart, y: y - rows + 1 };
        runStart = -1;
      }
    }
  }
  return undefined;
}
