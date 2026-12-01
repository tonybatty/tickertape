import { fail, type Failure } from "./error.js";

/**
 * A 1-bit image. One bit per dot, most significant bit first, each row padded with
 * zero bits to a whole byte. Ink is 1 (raster-encoding, Requirement 1).
 */
export interface Bitmap {
  width: number;
  height: number;
  data: Uint8Array;
}

export const bytesPerRow = (width: number): number => Math.ceil(width / 8);

const isPositiveWhole = (value: unknown): value is number =>
  typeof value === "number" && Number.isInteger(value) && value > 0;

/** An all-paper Bitmap. Sizes that are not positive whole numbers are a programming error, so this throws. */
export function createBitmap(width: number, height: number): Bitmap {
  if (!isPositiveWhole(width) || !isPositiveWhole(height)) {
    throw new RangeError(`A Bitmap needs a positive whole width and height, got ${width} by ${height}.`);
  }
  return { width, height, data: new Uint8Array(height * bytesPerRow(width)) };
}

/** Checks the size, the data length and the padding bits, and says which one is wrong. */
export function checkBitmap(b: Bitmap): { ok: true } | Failure {
  if (typeof b !== "object" || b === null) return fail("invalid-bitmap", "The Bitmap is not an object.");
  if (!isPositiveWhole(b.width)) return fail("invalid-bitmap", `The Bitmap width ${String(b.width)} is not a positive whole number.`);
  if (!isPositiveWhole(b.height)) return fail("invalid-bitmap", `The Bitmap height ${String(b.height)} is not a positive whole number.`);
  if (!(b.data instanceof Uint8Array)) return fail("invalid-bitmap", "The Bitmap data is not a Uint8Array.");
  const stride = bytesPerRow(b.width);
  if (b.data.length !== b.height * stride) {
    return fail(
      "invalid-bitmap",
      `The Bitmap data has ${b.data.length} bytes, but ${b.width} by ${b.height} dots needs ${b.height * stride}.`,
    );
  }
  const spare = stride * 8 - b.width;
  if (spare > 0) {
    const mask = (1 << spare) - 1;
    for (let y = 0; y < b.height; y++) {
      if ((b.data[y * stride + stride - 1]! & mask) !== 0) {
        return fail("invalid-bitmap", `The Bitmap has a padding bit set in row ${y}.`);
      }
    }
  }
  return { ok: true };
}

/** 1 for ink. A dot outside the Bitmap reads as paper. */
export function getDot(b: Bitmap, x: number, y: number): 0 | 1 {
  if (x < 0 || y < 0 || x >= b.width || y >= b.height) return 0;
  return ((b.data[y * bytesPerRow(b.width) + (x >> 3)]! >> (7 - (x & 7))) & 1) as 0 | 1;
}

/** A write outside the Bitmap is ignored. */
export function setDot(b: Bitmap, x: number, y: number, ink: boolean): void {
  if (x < 0 || y < 0 || x >= b.width || y >= b.height) return;
  const index = y * bytesPerRow(b.width) + (x >> 3);
  const bit = 0x80 >> (x & 7);
  b.data[index] = ink ? b.data[index]! | bit : b.data[index]! & ~bit;
}

function clipRect(b: Bitmap, x: number, y: number, w: number, h: number) {
  const x0 = Math.max(0, x);
  const y0 = Math.max(0, y);
  const x1 = Math.min(b.width, x + w);
  const y1 = Math.min(b.height, y + h);
  return { x0, y0, x1, y1 };
}

export function fillRect(b: Bitmap, x: number, y: number, w: number, h: number, ink: boolean): void {
  const { x0, y0, x1, y1 } = clipRect(b, x, y, w, h);
  for (let row = y0; row < y1; row++) for (let col = x0; col < x1; col++) setDot(b, col, row, ink);
}

export function invertRect(b: Bitmap, x: number, y: number, w: number, h: number): void {
  const { x0, y0, x1, y1 } = clipRect(b, x, y, w, h);
  for (let row = y0; row < y1; row++) for (let col = x0; col < x1; col++) setDot(b, col, row, getDot(b, col, row) === 0);
}

/** Draws `source` onto `target` with its top left at (x, y). Ink in the source sets ink; paper changes nothing. Clipped. */
export function blit(target: Bitmap, source: Bitmap, x: number, y: number): void {
  for (let row = 0; row < source.height; row++) {
    for (let col = 0; col < source.width; col++) {
      if (getDot(source, col, row) === 1) setDot(target, x + col, y + row, true);
    }
  }
}

export interface BitmapDiff {
  equal: boolean;
  differing: number;
  first?: { x: number; y: number };
  sizes?: { a: [number, number]; b: [number, number] };
}

/** Counts differing dots and finds the first one in reading order. Different sizes report the sizes and no dot. */
export function diffBitmaps(a: Bitmap, b: Bitmap): BitmapDiff {
  if (a.width !== b.width || a.height !== b.height) {
    return { equal: false, differing: 0, sizes: { a: [a.width, a.height], b: [b.width, b.height] } };
  }
  let differing = 0;
  let first: { x: number; y: number } | undefined;
  for (let y = 0; y < a.height; y++) {
    for (let x = 0; x < a.width; x++) {
      if (getDot(a, x, y) !== getDot(b, x, y)) {
        differing++;
        first ??= { x, y };
      }
    }
  }
  return first === undefined ? { equal: true, differing: 0 } : { equal: false, differing, first };
}
