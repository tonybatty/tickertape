import type { Bitmap } from "./bitmap.js";
import type { DecodedReceipt, DecodeResult } from "./driver.js";
import { fail } from "./error.js";
import type { NormalizedDeviceProfile } from "./profile.js";

// ESC/POS decoding (raster-encoding, Requirement 13). Written from the byte table in design.md,
// not from the encoder, so one wrong assumption cannot sit in both:
//
//   1B 40                          ESC @, once, first
//   <drawerOff bytes>              straight after ESC @, when the profile has any
//   1D 76 30 m xL xH yL yH d...    a Band, m = 0, xL + 256 xH bytes a row, yL + 256 yH rows
//   1D 56 00 | 1D 56 01            full or partial cut: ends a Receipt, after an optional feed (the tail)
//   1B 4A n                        feed n dots: before the first Band it is the head blank, after a Band a run of these ends a Receipt
//
// Anything else is an error with the byte offset. It never throws.

const malformed = (offset: number, message: string) =>
  fail("malformed-escpos", `Byte ${offset}: ${message}`, { offset });

export function decodeEscpos(bytes: Uint8Array, profile: NormalizedDeviceProfile): DecodeResult {
  try {
    return decodeUnsafe(bytes, profile);
  } catch (error) {
    return malformed(0, `The bytes could not be read (${error instanceof Error ? error.message : "unknown error"}).`);
  }
}

function decodeUnsafe(bytes: Uint8Array, profile: NormalizedDeviceProfile): DecodeResult {
  const headBytes = profile.printer.printHeadWidth / 8;
  const bandLimit = Math.max(1, Math.floor(Math.min(profile.escpos.bandRows, profile.printer.bandLimit)));
  const { drawerOff } = profile.escpos;
  const receipts: DecodedReceipt[] = [];

  let at = 0;
  if (bytes[0] !== 0x1b || bytes[1] !== 0x40) return malformed(0, "A job must start with ESC @ (1B 40).");
  at = 2;
  for (const expected of drawerOff) {
    if (bytes[at] !== expected) return malformed(at, "The drawer bytes from the profile are missing after ESC @.");
    at++;
  }

  let rows: Uint8Array[] = [];
  let feedDots = 0;
  let headFeedDots = 0;
  let feeding = false;
  let midCuts: number[] = [];

  const finish = (ended: "cut" | "feed"): void => {
    const data = new Uint8Array(rows.reduce((sum, chunk) => sum + chunk.length, 0));
    let position = 0;
    for (const chunk of rows) {
      data.set(chunk, position);
      position += chunk.length;
    }
    const bitmap: Bitmap = { width: headBytes * 8, height: data.length / headBytes, data };
    const one: DecodedReceipt = { bitmap, ended, feedDots };
    if (headFeedDots > 0) one.headFeedDots = headFeedDots;
    if (midCuts.length > 0) one.partialCutRows = midCuts;
    receipts.push(one);
    midCuts = [];
    rows = [];
    feedDots = 0;
    headFeedDots = 0;
    feeding = false;
  };

  while (at < bytes.length) {
    const b0 = bytes[at]!;
    const b1 = bytes[at + 1];
    const b2 = bytes[at + 2];
    if (b0 === 0x1d && b1 === 0x76 && b2 === 0x30) {
      if (at + 8 > bytes.length) return malformed(at, "A Band header is cut short.");
      const m = bytes[at + 3]!;
      const x = bytes[at + 4]! + 256 * bytes[at + 5]!;
      const y = bytes[at + 6]! + 256 * bytes[at + 7]!;
      if (m !== 0) return malformed(at, `A Band uses density mode ${m}, but only 0 is supported.`);
      if (x !== headBytes) return malformed(at, `A Band is ${x} bytes wide, but the profile's print head is ${headBytes} bytes.`);
      if (y < 1 || y > bandLimit) return malformed(at, `A Band has ${y} rows, but the limit is ${bandLimit}.`);
      const start = at + 8;
      if (start + x * y > bytes.length) {
        return malformed(at, `A Band says ${x * y} bytes of data, but only ${bytes.length - start} are left.`);
      }
      if (feeding) finish("feed");
      rows.push(bytes.slice(start, start + x * y));
      at = start + x * y;
    } else if (b0 === 0x1d && b1 === 0x56 && (b2 === 0x00 || b2 === 0x01)) {
      if (rows.length === 0) return malformed(at, "A cut came with no picture before it.");
      finish("cut");
      at += 3;
    } else if (b0 === 0x1d && b1 === 0x56 && b2 === 0x42) {
      // 1D 56 42 n: a partial cut in the middle of a receipt (stub-additions, Requirement 4.7).
      if (rows.length === 0) return malformed(at, "A partial cut came with no picture before it.");
      if (feeding) return malformed(at, "A partial cut came straight after a feed.");
      if (at + 4 > bytes.length) return malformed(at, "A partial cut is cut short.");
      if (bytes[at + 3] !== 0) return malformed(at, `A partial cut feeds ${bytes[at + 3]} units, but only 0 is supported.`);
      if (!profile.printer.partialCut) return malformed(at, "A partial cut came, but the profile says this printer cannot make one.");
      midCuts.push(rows.reduce((sum, chunk) => sum + chunk.length, 0) / headBytes);
      at += 4;
    } else if (b0 === 0x1b && b1 === 0x4a && b2 !== undefined) {
      if (rows.length === 0) {
        // A feed before the first Band is the head blank of the receipt (real-paper, Requirement 3).
        headFeedDots += b2;
        at += 3;
        continue;
      }
      feeding = true;
      feedDots += b2;
      at += 3;
    } else {
      return malformed(at, `The bytes ${b0.toString(16)} ${b1?.toString(16) ?? "end"} are not a command this decoder knows.`);
    }
  }

  if (rows.length > 0) {
    // A job without a cutter ends in a feed. With a feed of 0 dots there is no mark, so the end of the bytes ends it.
    if (feeding || profile.cutter === "none") finish("feed");
    else return malformed(bytes.length, "The last receipt has no cut after it.");
  }
  return { ok: true, receipts };
}
