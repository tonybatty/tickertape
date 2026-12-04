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

/** The blank before the first dash that makes the blank after the last dash the same, within one dot. */
function tearShift(width: number): number {
  const period = 2 * TEAR_DASH;
  const blankAfter = (shift: number): number => {
    const r = (width - shift) % period;
    return r === 0 ? TEAR_DASH : r > TEAR_DASH ? r - TEAR_DASH : 0;
  };
  let best = 0;
  for (let shift = 0; shift < period && shift < width; shift++) {
    if (Math.abs(shift - blankAfter(shift)) < Math.abs(best - blankAfter(best))) best = shift;
  }
  return best;
}

/**
 * The dashed line printed when there is no cutter: dashes 8 dots on and 8 dots off. The dashes are shifted so the
 * blank at each end is the same within one dot, so the line sits in the middle of the paper (spec fix-centre-paper).
 */
export function tearLineBitmap(width: number): Bitmap {
  const bitmap = createBitmap(width, TEAR_LINE_ROWS);
  const shift = tearShift(width);
  for (const y of TEAR_LINE_INK_ROWS) {
    for (let x = shift; x < width; x++) if (Math.floor((x - shift) / TEAR_DASH) % 2 === 0) setDot(bitmap, x, y, true);
  }
  return bitmap;
}

/** `ESC J` feeds that add up to `dots`, at most 255 each. */
function feed(dots: number, into: number[]): void {
  for (let left = dots; left > 0; left -= 255) into.push(ESC, 0x4a, Math.min(255, left));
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

function bands(bitmap: Bitmap, limit: number, into: number[], from = 0, to = bitmap.height): void {
  for (let row = from; row < to; row += limit) band(bitmap, row, Math.min(limit, to - row), into);
}

/**
 * `GS V 66 0`: ESC/POS function B, a partial cut after feeding to the cut position. It is used only in
 * the middle of a receipt, so the decoder never mistakes it for the cut that ends one (stub-additions,
 * design.md, "Why GS V 66 0"). A guess until the first real print.
 */
export const MID_CUT: readonly number[] = [GS, 0x56, 0x42, 0x00];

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

  // Cut rows inside each receipt. A row equal to the height is left out: the end of the receipt cuts there.
  const inside = job.receipts.map((receipt, index) => (job.cuts?.[index] ?? []).filter((row) => row < receipt.height));
  for (let index = 0; index < inside.length; index++) {
    if (inside[index]!.length > 0 && !profile.printer.partialCut) {
      return fail(
        "partial-cut-not-supported",
        `Receipt ${index} asks for a partial cut, but this printer profile does not say it can make one. Use a tear line, or set partialCut to true for a printer that can.`,
        { receiptIndex: index },
      );
    }
  }

  const limit = bandRowsFor(profile);
  const bytes: number[] = [ESC, 0x40, ...profile.escpos.drawerOff];
  const tear = tearLineBitmap(head);
  const feedDots = Math.round(profile.escpos.tearFeedMm * profile.printer.dotsPerMm);

  const headDots = Math.round(profile.escpos.headFeedMm * profile.printer.dotsPerMm);
  const tailDots = Math.round(profile.escpos.tailFeedMm * profile.printer.dotsPerMm);

  for (const [index, receipt] of job.receipts.entries()) {
    feed(headDots, bytes);
    let from = 0;
    for (const row of inside[index]!) {
      bands(receipt, limit, bytes, from, row);
      bytes.push(...MID_CUT);
      from = row;
    }
    bands(receipt, limit, bytes, from);
    if (profile.cutter === "none") {
      bands(tear, limit, bytes);
      feed(feedDots, bytes);
    } else {
      // The knife sits above the print head, so the paper is fed first and the cut lands below the last row (real-paper).
      feed(tailDots, bytes);
      bytes.push(GS, 0x56, profile.cutter === "full" ? 0x00 : 0x01);
    }
  }
  return { ok: true, outputs: [Uint8Array.from(bytes)] };
}
