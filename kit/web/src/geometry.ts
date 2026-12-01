import type { Bitmap } from "@tickertape/core";

// Dot-exact geometry and tiles (browser-printing, Requirement 7).

/** No canvas is taller than this many rows, so a phone's canvas limit is never reached. */
export const TILE_ROWS = 2000;

export interface PaperGeometry {
  scale: number;
  marginLeftDots: number;
  marginRightDots: number;
  paperWidthDots: number;
}

/**
 * The whole-number `scale` of one dot in screen pixels, and the blank paper at each side of the
 * print width. The scale is the largest whole number whose scaled paper width fits, or 1 when even
 * 1 does not fit. The margin is half the paper that the print width leaves over, rounded down.
 */
export function paperGeometry(widthDots: number, paperMm: number, dotsPerMm: number, availableDevicePixels: number): PaperGeometry {
  const margin = Math.max(0, Math.floor((paperMm * dotsPerMm - widthDots) / 2));
  const paperWidthDots = Math.max(widthDots, paperMm * dotsPerMm);
  const fit = Math.floor(availableDevicePixels / paperWidthDots);
  const scale = Number.isFinite(fit) ? Math.max(1, fit) : 1;
  return { scale, marginLeftDots: margin, marginRightDots: margin, paperWidthDots };
}

export function tileCount(rows: number): number {
  return rows > 0 ? Math.ceil(rows / TILE_ROWS) : 0;
}

/** Tile `index` of a Bitmap: its rows from `index * TILE_ROWS`, at most TILE_ROWS of them. Rows are contiguous, so this is a slice of `data`. */
export function tileBitmap(bitmap: Bitmap, index: number): Bitmap {
  const stride = Math.ceil(bitmap.width / 8);
  const first = Math.min(bitmap.height, Math.max(0, index) * TILE_ROWS);
  const last = Math.min(bitmap.height, first + TILE_ROWS);
  return { width: bitmap.width, height: last - first, data: bitmap.data.slice(first * stride, last * stride) };
}
