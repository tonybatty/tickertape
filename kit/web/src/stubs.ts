import type { Bitmap, CutMark } from "@tickertape/core";

// Tearing off one stub on the screen (stub-additions, Requirement 5). Pure functions only.

/** The index of the last mark whose row is at most `row`, or null when `row` is above the first mark. */
export function stubAtRow(marks: readonly CutMark[], row: number): number | null {
  let found: number | null = null;
  for (let i = 0; i < marks.length; i++) {
    if (marks[i]!.row <= row) found = i;
  }
  return found;
}

/** A copy of `bitmap` without the rows from `from` up to (not including) `to`. The rows below close up. */
export function removeRows(bitmap: Bitmap, from: number, to: number): Bitmap {
  const start = Math.max(0, Math.min(bitmap.height, Math.floor(from)));
  const end = Math.max(start, Math.min(bitmap.height, Math.floor(to)));
  const stride = Math.ceil(bitmap.width / 8);
  const data = new Uint8Array((bitmap.height - (end - start)) * stride);
  data.set(bitmap.data.subarray(0, start * stride));
  data.set(bitmap.data.subarray(end * stride), start * stride);
  return { width: bitmap.width, height: bitmap.height - (end - start), data };
}

/** The dot row under a tap `offsetPixels` CSS pixels below the top of the paper. */
export function tapRow(offsetPixels: number, scale: number, devicePixelRatio: number): number {
  const ratio = devicePixelRatio > 0 ? devicePixelRatio : 1;
  return Math.floor((Math.max(0, offsetPixels) * ratio) / Math.max(1, scale));
}
