import { decode, encode } from "fast-png";
import { checkBitmap, type Bitmap } from "./bitmap.js";
import { checkJob, type DecodeResult, type Driver, type EncodeResult, type Job } from "./driver.js";
import { fail } from "./error.js";

// The PNG Driver (raster-encoding, Requirement 12): one PNG file per receipt, for the screen
// and for golden images. Ink is black and paper is white. It ignores the cutter and ESC/POS
// settings and takes a Bitmap of any valid size. It uses no Node-only module.

/** A 1-bit greyscale PNG: in a PNG a 0 bit is black, so ink (1) is written as 0. */
function toPng(bitmap: Bitmap): Uint8Array {
  const data = new Uint8Array(bitmap.data.length);
  for (let i = 0; i < data.length; i++) data[i] = ~bitmap.data[i]! & 0xff;
  return encode({ width: bitmap.width, height: bitmap.height, data, depth: 1, channels: 1 });
}

function encodePng(job: Job): EncodeResult {
  const checked = checkJob(job);
  if (!checked.ok) return checked;
  try {
    return { ok: true, outputs: job.receipts.map(toPng) };
  } catch (error) {
    return fail("invalid-bitmap", `A receipt could not be written as a PNG (${error instanceof Error ? error.message : "unknown error"}).`);
  }
}

function decodePngBytes(bytes: Uint8Array): DecodeResult {
  try {
    const png = decode(bytes);
    if (png.channels !== 1 || (png.depth !== 1 && png.depth !== 8) || png.palette !== undefined) {
      return fail("malformed-png", `The PNG has ${png.channels} channels at ${png.depth} bits, but only 1 channel of 1 or 8 bits is supported.`);
    }
    const { width, height } = png;
    const stride = Math.ceil(width / 8);
    const data = new Uint8Array(height * stride);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const ink =
          png.depth === 1
            ? ((png.data[y * stride + (x >> 3)]! >> (7 - (x & 7))) & 1) === 0
            : png.data[y * width + x]! < 128;
        if (ink) data[y * stride + (x >> 3)]! |= 0x80 >> (x & 7);
      }
    }
    const bitmap: Bitmap = { width, height, data };
    const checked = checkBitmap(bitmap);
    if (!checked.ok) return fail("malformed-png", checked.error.message);
    return { ok: true, receipts: [{ bitmap, ended: "end", feedDots: 0 }] };
  } catch (error) {
    return fail("malformed-png", `The bytes are not a PNG file that can be read (${error instanceof Error ? error.message : "unknown error"}).`);
  }
}

export const pngDriver: Driver = {
  id: "png",
  encode: (job) => encodePng(job),
  decode: (bytes) => decodePngBytes(bytes),
};
