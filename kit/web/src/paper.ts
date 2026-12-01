import { escposDriver, type Bitmap, type NormalizedDeviceProfile } from "@tickertape/core";
import { webFail, type Result } from "./transport.js";

// Paper from bytes (browser-printing, Requirement 5). The paper on screen is what the real ESC/POS
// decoder reads from the bytes consumed so far, never a count from a separate formula.
//
// The command walker is written from the byte table in the comment of
// kit/core/src/raster/escpos-decode.ts:
//
//   1B 40                          ESC @, first
//   <drawerOff bytes>              straight after ESC @
//   1D 76 30 m xL xH yL yH d...    a Band, m = 0, xL + 256 xH bytes a row, yL + 256 yH rows
//   1D 56 00 | 1D 56 01            a cut
//   1D 56 42 n                     a partial cut in the middle of a receipt (stub-additions)
//   1B 4A n                        a feed

const ESC = 0x1b;
const GS = 0x1d;

const malformed = (offset: number, message: string) => webFail("malformed-escpos", `Byte ${offset}: ${message}`, undefined, offset);

/**
 * The Bitmap that the decoder reads from the first `consumed` bytes, or `null` when there is no
 * whole row yet. A command that is only partly there is left out, and a Band that is only partly
 * there is cut to its whole rows. The cut bytes are read with a copy of the profile whose cutter
 * is `none`, so a job that has not reached its cut still decodes. It never throws.
 */
export function paperFromBytes(bytes: Uint8Array, consumed: number, profile: NormalizedDeviceProfile): Result<{ bitmap: Bitmap | null }> {
  try {
    return paperUnsafe(bytes, consumed, profile);
  } catch (error) {
    return malformed(0, `The bytes could not be read (${error instanceof Error ? error.message : "unknown error"}).`);
  }
}

function paperUnsafe(bytes: Uint8Array, consumed: number, profile: NormalizedDeviceProfile): Result<{ bitmap: Bitmap | null }> {
  const n = Number.isFinite(consumed) ? Math.max(0, Math.min(bytes.length, Math.floor(consumed))) : 0;
  const { drawerOff } = profile.escpos;
  const prefix = [ESC, 0x40, ...drawerOff];
  for (let at = 0; at < Math.min(n, prefix.length); at++) {
    if (bytes[at] !== prefix[at]) return malformed(at, at < 2 ? "A job must start with ESC @ (1B 40)." : "The drawer bytes from the profile are missing after ESC @.");
  }
  if (n < prefix.length) return { ok: true, bitmap: null };

  const headBytes = profile.printer.printHeadWidth / 8;
  const bandLimit = Math.max(1, Math.floor(Math.min(profile.escpos.bandRows, profile.printer.bandLimit)));
  const pieces: Uint8Array[] = [bytes.subarray(0, prefix.length)];
  let at = prefix.length;

  while (at < n) {
    const b0 = bytes[at]!;
    const b1 = at + 1 < n ? bytes[at + 1] : undefined;
    const b2 = at + 2 < n ? bytes[at + 2] : undefined;
    if (b0 !== ESC && b0 !== GS) return malformed(at, `The byte ${b0.toString(16)} does not start a command this reader knows.`);
    if (b1 !== undefined) {
      const known = b0 === ESC ? b1 === 0x4a : b1 === 0x76 || b1 === 0x56;
      if (!known) return malformed(at, `The bytes ${b0.toString(16)} ${b1.toString(16)} are not a command this reader knows.`);
    }
    if (b0 === GS && b1 === 0x76 && b2 !== undefined && b2 !== 0x30) return malformed(at, "A Band must start 1D 76 30.");
    if (b0 === GS && b1 === 0x56 && b2 !== undefined && b2 !== 0x00 && b2 !== 0x01 && b2 !== 0x42) {
      return malformed(at, "A cut must be 1D 56 00, 1D 56 01 or 1D 56 42 n.");
    }

    if (b0 === GS && b1 === 0x76) {
      if (at + 8 > n) break; // The header is not all here yet.
      const m = bytes[at + 3]!;
      const x = bytes[at + 4]! + 256 * bytes[at + 5]!;
      const y = bytes[at + 6]! + 256 * bytes[at + 7]!;
      if (m !== 0) return malformed(at, `A Band uses density mode ${m}, but only 0 is supported.`);
      if (x !== headBytes) return malformed(at, `A Band is ${x} bytes wide, but the print head is ${headBytes} bytes.`);
      if (y < 1 || y > bandLimit) return malformed(at, `A Band has ${y} rows, but the limit is ${bandLimit}.`);
      const start = at + 8;
      const wholeRows = Math.floor((n - start) / x);
      if (wholeRows >= y) {
        pieces.push(bytes.subarray(at, start + x * y));
        at = start + x * y;
        continue;
      }
      if (wholeRows >= 1) {
        const header = bytes.slice(at, start);
        header[6] = wholeRows & 0xff;
        header[7] = wholeRows >> 8;
        pieces.push(header, bytes.subarray(start, start + x * wholeRows));
      }
      break;
    }
    // A partial cut in the middle of a receipt (1D 56 42 n, stub-additions) is four bytes. A cut or a feed is three.
    const size = b0 === GS && b1 === 0x56 && b2 === 0x42 ? 4 : 3;
    if (at + size > n) break;
    pieces.push(bytes.subarray(at, at + size));
    at += size;
  }

  const cut = new Uint8Array(pieces.reduce((sum, piece) => sum + piece.length, 0));
  let position = 0;
  for (const piece of pieces) {
    cut.set(piece, position);
    position += piece.length;
  }
  const decoded = escposDriver.decode(cut, { ...profile, cutter: "none" });
  if (!decoded.ok) {
    const offset = Math.max(0, Math.min(decoded.error.offset ?? 0, n - 1));
    return malformed(offset, decoded.error.message.replace(/^Byte \d+: /, ""));
  }
  return { ok: true, bitmap: decoded.receipts[0]?.bitmap ?? null };
}

/** One pixel per dot for the first `rows` rows: ink is black and paper is white, both opaque. */
export function bitmapToRgba(bitmap: Bitmap, rows: number): Uint8ClampedArray {
  const count = Math.max(0, Math.min(bitmap.height, Math.floor(rows)));
  const stride = Math.ceil(bitmap.width / 8);
  const out = new Uint8ClampedArray(count * bitmap.width * 4);
  let o = 0;
  for (let y = 0; y < count; y++) {
    for (let x = 0; x < bitmap.width; x++) {
      const shade = (bitmap.data[y * stride + (x >> 3)]! >> (7 - (x & 7))) & 1 ? 0 : 255;
      out[o++] = shade;
      out[o++] = shade;
      out[o++] = shade;
      out[o++] = 255;
    }
  }
  return out;
}
