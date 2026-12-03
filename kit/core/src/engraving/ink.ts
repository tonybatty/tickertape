import { getDot, type Bitmap } from "../raster/bitmap.js";

/** The most ink a drawing may have, as a share of all its dots. The same cap as the story plates. */
export const INK_SHARE_LIMIT = 0.35;
/** A near-solid band this long, in millimetres, is over the limit (roadmap: about 20 mm). */
export const BAND_LIMIT_MM = 20;
const BAND_ROWS = 8;
const BAND_FRACTION = 0.85;

export interface InkReport {
  /** Inked dots over all dots, 0 to 1. */
  inkShare: number;
  /** Where a near-solid band of `BAND_LIMIT_MM` or more starts, or undefined when there is none. */
  band: { x: number; y: number } | undefined;
  /** True when the share is at most `INK_SHARE_LIMIT` and there is no near-solid band. */
  withinLimit: boolean;
}

/**
 * Checks a drawing against the ink limit: at most 35 percent ink, and no run of `BAND_LIMIT_MM` of
 * columns where more than 85 percent of an 8 dot tall band is ink. `dotsPerMm` is 8 for both papers.
 */
export function inkReport(bitmap: Bitmap, dotsPerMm = 8): InkReport {
  const { width, height } = bitmap;
  let ink = 0;
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) ink += getDot(bitmap, x, y);
  const inkShare = ink / (width * height);

  const length = Math.round(BAND_LIMIT_MM * dotsPerMm);
  let band: { x: number; y: number } | undefined;
  if (height >= BAND_ROWS && width >= length) {
    const counts = new Array<number>(width).fill(0);
    scan: for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        counts[x]! += getDot(bitmap, x, y);
        if (y >= BAND_ROWS) counts[x]! -= getDot(bitmap, x, y - BAND_ROWS);
      }
      if (y < BAND_ROWS - 1) continue;
      let start = -1;
      for (let x = 0; x <= width; x++) {
        const dark = x < width && counts[x]! > BAND_FRACTION * BAND_ROWS;
        if (dark && start < 0) start = x;
        if (!dark && start >= 0) {
          if (x - start >= length) {
            band = { x: start, y: y - BAND_ROWS + 1 };
            break scan;
          }
          start = -1;
        }
      }
    }
  }
  return { inkShare, band, withinLimit: inkShare <= INK_SHARE_LIMIT && band === undefined };
}
