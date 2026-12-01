import { checkBitmap, type Bitmap } from "./bitmap.js";
import { fail, type Result } from "./error.js";
import type { DriverId, NormalizedDeviceProfile } from "./profile.js";

// The Driver contract (raster-encoding, Requirement 7). A Driver turns Bitmaps into bytes and
// back. It is a pure function of its inputs: no I/O, no clock, no random values. A Transport,
// which moves bytes to a device, is a separate thing that this spec does not build.

/** One or more receipts sent together, one Bitmap each. */
export interface Job {
  receipts: readonly Bitmap[];
}

export interface DecodedReceipt {
  bitmap: Bitmap;
  /** What ended the receipt: a cut command, a paper feed (no cutter), or the end of a file. */
  ended: "cut" | "feed" | "end";
  /** Dots of paper fed at the end, from `ESC J` feeds. 0 for a cut or a file. */
  feedDots: number;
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
  return { ok: true };
}
