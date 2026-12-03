import type { Bitmap } from "@tickertape/core";

// The stepped feed of the on-screen press (press-slot, Requirement 2). Pure: no clock, no page.

/** Rows in one step of the feed: one line of body text, 4 mm at 8 dots a millimetre. */
export const STEP_ROWS = 32;
/** The least a step waits, unless the receipt is longer than the longest feed. */
export const MIN_STEP_MS = 70;
/** A solid black step waits this much more than a blank one, times its share of black. */
export const BLACK_SLOWDOWN = 2.2;
/** How long the press stays in the window view after a successful job. */
export const CUT_MS = 900;

/** The wait of one step: its normal share, never under the floor, longer by the share of black dots. */
export function stepWait(normalMs: number, blackShare: number): number {
  const share = Math.min(1, Math.max(0, blackShare));
  return Math.max(MIN_STEP_MS, normalMs) * (1 + BLACK_SLOWDOWN * share);
}

const ONES = Uint8Array.from({ length: 256 }, (_, n) => {
  let count = 0;
  for (let v = n; v > 0; v >>= 1) count += v & 1;
  return count;
});

/** The share of black dots, 0 to 1, of each step of `STEP_ROWS` rows of the bitmap. Padding bits are zero, so they add nothing. */
export function stepShares(bitmap: Bitmap): number[] {
  const stride = Math.ceil(bitmap.width / 8);
  const shares: number[] = [];
  for (let from = 0; from < bitmap.height; from += STEP_ROWS) {
    const to = Math.min(bitmap.height, from + STEP_ROWS);
    let ink = 0;
    for (let i = from * stride; i < to * stride; i++) ink += ONES[bitmap.data[i]!]!;
    shares.push(ink / (bitmap.width * (to - from)));
  }
  return shares;
}

/** The same shares for a feed in reverse order: step 0 is the last `STEP_ROWS` rows of the bitmap, then the rows above them (downward-feed spec). */
export function tailShares(bitmap: Bitmap): number[] {
  const stride = Math.ceil(bitmap.width / 8);
  const shares: number[] = [];
  for (let to = bitmap.height; to > 0; to -= STEP_ROWS) {
    const from = Math.max(0, to - STEP_ROWS);
    let ink = 0;
    for (let i = from * stride; i < to * stride; i++) ink += ONES[bitmap.data[i]!]!;
    shares.push(ink / (bitmap.width * (to - from)));
  }
  return shares;
}

/**
 * The wait of every step, in milliseconds. `dotsPerSecond` is the speed after the longest-feed rule.
 * When `longestMs` is given and the receipt takes all of it, the floor is off and the total is exactly `longestMs`:
 * the extra time of black steps is taken back from the blank ones.
 */
export function planFeed(o: { shares: readonly number[]; rows: number; dotsPerSecond: number; longestMs?: number }): number[] {
  const count = o.shares.length;
  const rowsOf = (i: number): number => Math.min(STEP_ROWS, o.rows - i * STEP_ROWS);
  const normal = (i: number): number => (o.dotsPerSecond > 0 ? (rowsOf(i) / o.dotsPerSecond) * 1000 : 0);
  const capped = o.longestMs !== undefined && o.dotsPerSecond > 0 && (o.rows / o.dotsPerSecond) * 1000 >= o.longestMs * (1 - 1e-9);
  const waits = o.shares.map((share, i) =>
    capped ? normal(i) * (1 + BLACK_SLOWDOWN * share) : stepWait((normal(i) * STEP_ROWS) / rowsOf(i), share) * (rowsOf(i) / STEP_ROWS),
  );
  if (!capped) return waits;
  const longest = o.longestMs!;
  for (let pass = 0; pass < 4; pass++) {
    const excess = waits.reduce((a, b) => a + b, 0) - longest;
    if (excess <= 1e-9) return waits;
    const weights = o.shares.map((share, i) => (1 - share) * normal(i));
    const total = weights.reduce((a, b) => a + b, 0);
    if (total <= 0) break;
    for (let i = 0; i < count; i++) waits[i] = Math.max(0, waits[i]! - (excess * weights[i]!) / total);
  }
  const sum = waits.reduce((a, b) => a + b, 0);
  return sum > longest ? waits.map((w) => (w * longest) / sum) : waits;
}
