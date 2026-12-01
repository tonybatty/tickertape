import type { Bitmap } from "@tickertape/core";

// The developer ruler (browser-printing, Requirement 10): how long a receipt is and how heavy.

const INK_BITS: readonly number[] = Array.from({ length: 256 }, (_, byte) => {
  let count = 0;
  for (let b = byte; b > 0; b >>= 1) count += b & 1;
  return count;
});

/**
 * `lengthCm` is the paper length of the first `rows` rows. `inkMetres` is the ink dots in those
 * rows laid end to end, one dot being 1 / dotsPerMm millimetres. It lets a developer compare how
 * heavy two receipts are. It is not a claim about the paper. Rows beyond the Bitmap count as none.
 */
export function rulerReading(bitmap: Bitmap, rows: number, dotsPerMm: number): { lengthCm: number; inkMetres: number } {
  const counted = Math.max(0, Math.min(bitmap.height, Math.floor(rows)));
  const stride = Math.ceil(bitmap.width / 8);
  let ink = 0;
  for (let i = 0; i < counted * stride; i++) ink += INK_BITS[bitmap.data[i]!]!;
  return { lengthCm: counted / dotsPerMm / 10, inkMetres: ink / (dotsPerMm * 1000) };
}
