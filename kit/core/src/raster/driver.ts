import { checkBitmap, type Bitmap } from "./bitmap.js";
import { fail, type Result } from "./error.js";
import type { DriverId, NormalizedDeviceProfile } from "./profile.js";

// The Driver contract (raster-encoding, Requirement 7). A Driver turns Bitmaps into bytes and
// back. It is a pure function of its inputs: no I/O, no clock, no random values. A Transport,
// which moves bytes to a device, is a separate thing that this spec does not build.

/** One or more receipts sent together, one Bitmap each. */
export interface Job {
  receipts: readonly Bitmap[];
  /** For each receipt, the ascending dot rows where a partial cut goes in the middle of it (stub-additions, Requirement 4). */
  cuts?: readonly (readonly number[])[];
}

export interface DecodedReceipt {
  bitmap: Bitmap;
  /** What ended the receipt: a cut command, a paper feed (no cutter), or the end of a file. */
  ended: "cut" | "feed" | "end";
  /** Dots of paper fed at the end, from `ESC J` feeds, before a cut or alone. 0 for a file. */
  feedDots: number;
  /** Dots of paper fed before the first row, from `ESC J` feeds. Present only when there is one (real-paper). The Bitmap never includes it. */
  headFeedDots?: number;
  /** Dot rows of the partial cuts inside the receipt, in order. Present only when there is one or more. */
  partialCutRows?: readonly number[];
}

export type EncodeResult = Result<{ outputs: readonly Uint8Array[] }>;
export type DecodeResult = Result<{ receipts: readonly DecodedReceipt[] }>;

export interface Driver {
  readonly id: DriverId;
  /** One output for the whole Job (ESC/POS) or one per Receipt (PNG). On failure there are no bytes at all. */
  encode(job: Job, profile: NormalizedDeviceProfile): EncodeResult;
  /** Reads one output back. Never throws. */
  decode(bytes: Uint8Array, profile: NormalizedDeviceProfile): DecodeResult;
}

/** The checks both Drivers share: the Job has a Receipt, and every Bitmap is well formed. */
export function checkJob(job: Job): Result {
  if (!Array.isArray(job?.receipts) || job.receipts.length === 0) {
    return fail("empty-job", "The job has no receipt to print. Add at least one receipt.");
  }
  for (let index = 0; index < job.receipts.length; index++) {
    const checked = checkBitmap(job.receipts[index]!);
    if (!checked.ok) {
      return fail("invalid-bitmap", `Receipt ${index}: ${checked.error.message}`, { receiptIndex: index });
    }
  }
  if (job.cuts !== undefined) {
    if (!Array.isArray(job.cuts) || job.cuts.length !== job.receipts.length) {
      return fail("invalid-cuts", `The job has ${job.receipts.length} receipts, so cuts must be a list of ${job.receipts.length} lists of rows.`);
    }
    for (let index = 0; index < job.receipts.length; index++) {
      const rows: unknown = job.cuts[index];
      const height = job.receipts[index]!.height;
      const good =
        Array.isArray(rows) &&
        rows.every(
          (row: unknown, i: number) =>
            Number.isInteger(row) && (row as number) >= 1 && (row as number) <= height && (i === 0 || (row as number) > (rows[i - 1] as number)),
        );
      if (!good) {
        return fail(
          "invalid-cuts",
          `Receipt ${index}: the cut rows must be whole numbers in ascending order, from 1 to the height of the receipt (${height}).`,
          { receiptIndex: index },
        );
      }
    }
  }
  return { ok: true };
}
