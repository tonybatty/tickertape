import { createBitmap, setDot, type Bitmap } from "./bitmap.js";
import { checkJob, type EncodeResult, type Job } from "./driver.js";
import { fail } from "./error.js";
import type { NormalizedDeviceProfile } from "./profile.js";

// ESC/POS raster encoding (raster-encoding, Requirements 9, 10 and 11).
//
//   ESC @      1B 40                          initialize, once per Job
//   GS v 0     1D 76 30 m xL xH yL yH d...    one Band of raster rows, m = 0
//   GS V       1D 56 00 | 1D 56 01            full or partial cut
//   ESC J      1B 4A n                        feed n dots
//
// The cash drawer pulse command (ESC p) is never written.

export const ESC = 0x1b;
export const GS = 0x1d;

/** Height of the Tear_Line Band, in rows. */
export const TEAR_LINE_ROWS = 8;
/** Rows of the Tear_Line Band that carry the dashes, counted from the top. */
const TEAR_LINE_INK_ROWS: readonly number[] = [3, 4];
const TEAR_DASH = 8;

/** The dashed line printed when there is no cutter: dashes 8 dots on and 8 dots off, from ink. */
export function tearLineBitmap(width: number): Bitmap {
  const bitmap = createBitmap(width, TEAR_LINE_ROWS);
  for (const y of TEAR_LINE_INK_ROWS) {
    for (let x = 0; x < width; x++) if (Math.floor(x / TEAR_DASH) % 2 === 0) setDot(bitmap, x, y, true);
  }
  return bitmap;
}

/** The most rows one Band may have: the smaller of the profile's limit and the printer's. */
export function bandRowsFor(profile: NormalizedDeviceProfile): number {
  return Math.max(1, Math.floor(Math.min(profile.escpos.bandRows, profile.printer.bandLimit)));
}

function band(bitmap: Bitmap, firstRow: number, rows: number, into: number[]): void {
  const stride = bitmap.width / 8;
  into.push(GS, 0x76, 0x30, 0x00, stride & 0xff, stride >> 8, rows & 0xff, rows >> 8);
  const start = firstRow * stride;
  for (let i = start; i < start + rows * stride; i++) into.push(bitmap.data[i]!);
}

function bands(bitmap: Bitmap, limit: number, into: number[]): void {
  for (let row = 0; row < bitmap.height; row += limit) band(bitmap, row, Math.min(limit, bitmap.height - row), into);
}

/**
 * Turns a Job into one chunk of bytes. Everything is checked first, so a Job that cannot be
 * printed faithfully gives an error and no bytes at all. Nothing is cropped, padded or rescaled.
 */
export function encodeEscpos(job: Job, profile: NormalizedDeviceProfile): EncodeResult {
  const checked = checkJob(job);
  if (!checked.ok) return checked;

  const head = profile.printer.printHeadWidth;
  if (head % 8 !== 0) {
    return fail("width-not-byte-aligned", `The print head is ${head} dots wide. ESC/POS raster rows are whole bytes, so the width must be a multiple of 8.`);
  }
  for (let index = 0; index < job.receipts.length; index++) {
    const width = job.receipts[index]!.width;
    if (width !== head) {
      return fail(
        "width-mismatch",
        `Receipt ${index} is ${width} dots wide, but the print head is ${head}. Render the receipt for this printer's profile.`,
        { receiptIndex: index },
      );
    }
  }

  const limit = bandRowsFor(profile);
  const bytes: number[] = [ESC, 0x40, ...profile.escpos.drawerOff];
  const tear = tearLineBitmap(head);
  const feedDots = Math.round(profile.escpos.tearFeedMm * profile.printer.dotsPerMm);

  for (const receipt of job.receipts) {
    bands(receipt, limit, bytes);
    if (profile.cutter === "none") {
      bands(tear, limit, bytes);
      for (let left = feedDots; left > 0; left -= 255) bytes.push(ESC, 0x4a, Math.min(255, left));
    } else {
      bytes.push(GS, 0x56, profile.cutter === "full" ? 0x00 : 0x01);
    }
  }
  return { ok: true, outputs: [Uint8Array.from(bytes)] };
}
