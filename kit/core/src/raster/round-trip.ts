import { diffBitmaps, type Bitmap } from "./bitmap.js";
import type { DecodedReceipt, Driver, Job } from "./driver.js";
import { tearLineBitmap } from "./escpos-encode.js";
import type { NormalizedDeviceProfile } from "./profile.js";

export type RoundTripResult =
  | { ok: true }
  | { ok: false; problem: string; receiptIndex?: number; first?: { x: number; y: number } };

/** The Bitmap with the Tear_Line rows added below, which is what an ESC/POS job without a cutter decodes to. */
function withTearLine(bitmap: Bitmap): Bitmap {
  const tear = tearLineBitmap(bitmap.width);
  const data = new Uint8Array(bitmap.data.length + tear.data.length);
  data.set(bitmap.data);
  data.set(tear.data, bitmap.data.length);
  return { width: bitmap.width, height: bitmap.height + tear.height, data };
}

/**
 * Encodes a Job, decodes every output and compares each Receipt dot for dot with its input.
 * It returns the first problem it finds. It never throws and never hides a comparison failure.
 */
export function roundTrip(driver: Driver, job: Job, profile: NormalizedDeviceProfile): RoundTripResult {
  const encoded = driver.encode(job, profile);
  if (!encoded.ok) return { ok: false, problem: `encode failed: ${encoded.error.code}: ${encoded.error.message}` };

  const decoded: DecodedReceipt[] = [];
  for (const [index, output] of encoded.outputs.entries()) {
    const result = driver.decode(output, profile);
    if (!result.ok) return { ok: false, problem: `decode failed on output ${index}: ${result.error.code}: ${result.error.message}` };
    decoded.push(...result.receipts);
  }
  if (decoded.length !== job.receipts.length) {
    return { ok: false, problem: `${job.receipts.length} receipts went in and ${decoded.length} came out.` };
  }

  for (const [index, original] of job.receipts.entries()) {
    const got = decoded[index]!;
    const tear = driver.id === "escpos-raster" && profile.cutter === "none";
    const expected = tear ? withTearLine(original) : original;
    const diff = diffBitmaps(expected, got.bitmap);
    if (!diff.equal) {
      const where = diff.sizes
        ? `sizes differ: expected ${diff.sizes.a.join(" by ")}, got ${diff.sizes.b.join(" by ")}`
        : `${diff.differing} dots differ, the first at ${diff.first!.x},${diff.first!.y}`;
      return { ok: false, problem: `receipt ${index}: ${where}`, receiptIndex: index, ...(diff.first ? { first: diff.first } : {}) };
    }
    if (driver.id === "escpos-raster") {
      const want = (job.cuts?.[index] ?? []).filter((row) => row !== original.height);
      const have = got.partialCutRows ?? [];
      if (want.length !== have.length || want.some((row, i) => row !== have[i])) {
        return {
          ok: false,
          problem: `receipt ${index} had partial cuts at ${want.join(", ") || "none"} but decoded ${have.join(", ") || "none"}.`,
          receiptIndex: index,
        };
      }
    }
    const wantEnded = driver.id === "png" ? "end" : profile.cutter === "none" ? "feed" : "cut";
    if (got.ended !== wantEnded) {
      return { ok: false, problem: `receipt ${index} ended with ${got.ended}, expected ${wantEnded}.`, receiptIndex: index };
    }
    if (driver.id === "escpos-raster") {
      const feedMm = tear ? profile.escpos.tearFeedMm : profile.escpos.tailFeedMm;
      const wantFeed = Math.round(feedMm * profile.printer.dotsPerMm);
      if (got.feedDots !== wantFeed) {
        return { ok: false, problem: `receipt ${index} fed ${got.feedDots} dots, expected ${wantFeed}.`, receiptIndex: index };
      }
    }
  }
  return { ok: true };
}
