import { decode } from "fast-png";
import type { ImageData } from "../types.js";
import type { PlacedItem } from "../layout/types.js";
import { createBitmap, setDot, type Bitmap } from "./bitmap.js";
import { fail, type Failure, type Result } from "./error.js";

// The Image_Pipeline (raster-encoding, Requirement 5): decode a PNG, resample it, level it
// and turn it into dots. Everything is integer arithmetic so every platform gives the same dots.

export type ImageKind = "flat" | "lineart" | "photo";

export interface Luma {
  width: number;
  height: number;
  /** Brightness 0 to 255, one value per pixel, row by row. */
  luma: Uint8Array;
}

function base64Bytes(text: string): Uint8Array | undefined {
  try {
    const binary = atob(text);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return bytes;
  } catch {
    return undefined;
  }
}

const roundedLuma = (r: number, g: number, b: number): number => Math.floor((299 * r + 587 * g + 114 * b + 500) / 1000);

/** Blends a value over white by alpha 0 to 255. */
const overWhite = (value: number, alpha: number): number => Math.floor((alpha * value + (255 - alpha) * 255 + 127) / 255);

/** Reads PNG bytes into brightness values. Alpha is blended over white. */
export function decodePng(bytes: Uint8Array): Result<Luma> {
  let png: ReturnType<typeof decode>;
  try {
    png = decode(bytes);
  } catch (error) {
    return fail("image-decode-failed", `The image is not a PNG file that can be read (${error instanceof Error ? error.message : "unknown error"}).`);
  }
  const { width, height, depth, channels, palette, transparency } = png;
  const data = png.data;
  const max = (1 << depth) - 1;
  const luma = new Uint8Array(width * height);

  // Sample (x, channel) of row y, at its own depth.
  const rowSamples = width * channels;
  const rowBytes = depth < 8 ? Math.ceil((rowSamples * depth) / 8) : rowSamples;
  const sample = (y: number, index: number): number => {
    if (depth === 8) return data[y * rowBytes + index]!;
    if (depth === 16) return data[y * rowBytes + index]!;
    const bit = index * depth;
    return (data[y * rowBytes + (bit >> 3)]! >> (8 - depth - (bit & 7))) & max;
  };
  const to8 = (value: number): number => (depth === 8 ? value : depth === 16 ? value >> 8 : Math.floor((value * 255 + max / 2) / max));

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const base = x * channels;
      let value: number;
      let alpha = 255;
      if (palette !== undefined) {
        const entry = palette[sample(y, base)] ?? [0, 0, 0];
        value = roundedLuma(entry[0]!, entry[1]!, entry[2]!);
        if (entry.length > 3) alpha = entry[3]!;
      } else if (channels === 1 || channels === 2) {
        const raw = sample(y, base);
        value = to8(raw);
        if (channels === 2) alpha = to8(sample(y, base + 1));
        else if (transparency !== undefined && transparency[0] === raw) alpha = 0;
      } else {
        const r = sample(y, base);
        const g = sample(y, base + 1);
        const b = sample(y, base + 2);
        value = roundedLuma(to8(r), to8(g), to8(b));
        if (channels === 4) alpha = to8(sample(y, base + 3));
        else if (transparency !== undefined && transparency[0] === r && transparency[1] === g && transparency[2] === b) alpha = 0;
      }
      luma[y * width + x] = alpha === 255 ? value : overWhite(value, alpha);
    }
  }
  return { ok: true, width, height, luma };
}

/** Decodes the base64 PNG in an ImageData and checks its size against the declared one. */
export function decodeImage(image: ImageData): Result<Luma> {
  const bytes = base64Bytes(image.data);
  if (bytes === undefined) return fail("image-decode-failed", "The image data is not valid base64.");
  const decoded = decodePng(bytes);
  if (!decoded.ok) return decoded;
  if (decoded.width !== image.width || decoded.height !== image.height) {
    return fail(
      "image-size-mismatch",
      `The image is ${decoded.width} by ${decoded.height} dots, but it was declared as ${image.width} by ${image.height}.`,
    );
  }
  return decoded;
}

/** Resamples along one axis: area average when shrinking, nearest neighbour when growing. */
function resampleAxis(values: Uint8Array, length: number, lines: number, to: number, vertical: boolean): Uint8Array {
  // `length` is the size along the axis, `lines` the number of rows (or columns) of the other axis.
  const out = new Uint8Array(vertical ? lines * to : to * lines);
  for (let line = 0; line < lines; line++) {
    for (let i = 0; i < to; i++) {
      let value: number;
      const at = (j: number): number => (vertical ? values[j * lines + line]! : values[line * length + j]!);
      if (to === length) {
        value = at(i);
      } else if (to > length) {
        value = at(Math.min(length - 1, Math.floor(((2 * i + 1) * length) / (2 * to))));
      } else {
        // Output cell i covers [i * length, (i + 1) * length) and source pixel j covers [j * to, (j + 1) * to).
        const start = i * length;
        const end = start + length;
        let sum = 0;
        for (let j = Math.floor(start / to); j * to < end; j++) {
          const overlap = Math.min(end, (j + 1) * to) - Math.max(start, j * to);
          if (overlap > 0) sum += overlap * at(j);
        }
        value = Math.floor((2 * sum + length) / (2 * length));
      }
      if (vertical) out[i * lines + line] = value;
      else out[line * to + i] = value;
    }
  }
  return out;
}

export function resampleLuma(luma: Uint8Array, w: number, h: number, toW: number, toH: number): Uint8Array {
  const across = resampleAxis(luma, w, h, toW, false);
  return resampleAxis(across, h, toW, toH, true);
}

function histogram(luma: Uint8Array): Uint32Array {
  const bins = new Uint32Array(256);
  for (const value of luma) bins[value]!++;
  return bins;
}

/** The smallest brightness at which `percent` percent of the pixels have been reached. */
function percentile(bins: Uint32Array, total: number, percent: number): number {
  let running = 0;
  for (let v = 0; v < 256; v++) {
    running += bins[v]!;
    if (running * 100 >= percent * total) return v;
  }
  return 255;
}

export function classifyImage(luma: Uint8Array): ImageKind {
  const bins = histogram(luma);
  const total = luma.length;
  if (percentile(bins, total, 99) - percentile(bins, total, 1) < 32) return "flat";
  let mid = 0;
  for (let v = 64; v <= 192; v++) mid += bins[v]!;
  return mid * 100 <= 15 * total ? "lineart" : "photo";
}

/** The Otsu threshold: the brightness that best splits dark pixels from light ones. */
function otsu(bins: Uint32Array, total: number): number {
  let sumAll = 0;
  for (let v = 0; v < 256; v++) sumAll += v * bins[v]!;
  let weightBelow = 0;
  let sumBelow = 0;
  let best = 0;
  let bestScore = -1;
  for (let t = 0; t < 256; t++) {
    weightBelow += bins[t]!;
    if (weightBelow === 0) continue;
    const weightAbove = total - weightBelow;
    if (weightAbove === 0) break;
    sumBelow += t * bins[t]!;
    const meanBelow = sumBelow / weightBelow;
    const meanAbove = (sumAll - sumBelow) / weightAbove;
    const score = weightBelow * weightAbove * (meanBelow - meanAbove) ** 2;
    if (score > bestScore) {
      bestScore = score;
      best = t;
    }
  }
  // `best` is the last value of the dark class, so values up to and including it are ink.
  return best + 1;
}

/** Converts brightness values to a Bitmap, by the rule for the image's kind (Requirement 5.6). */
export function lumaToDots(luma: Uint8Array, w: number, h: number, kind: ImageKind): Bitmap {
  const bitmap = createBitmap(w, h);
  const bins = histogram(luma);
  const total = luma.length;

  if (kind === "flat") {
    luma.forEach((value, i) => {
      if (value < 128) setDot(bitmap, i % w, Math.floor(i / w), true);
    });
  } else if (kind === "lineart") {
    const threshold = Math.min(192, Math.max(64, otsu(bins, total)));
    luma.forEach((value, i) => {
      if (value < threshold) setDot(bitmap, i % w, Math.floor(i / w), true);
    });
  } else {
    const black = Math.min(percentile(bins, total, 1), 64);
    const white = Math.max(percentile(bins, total, 99), 128);
    const work = new Int32Array(total);
    for (let i = 0; i < total; i++) {
      work[i] = Math.min(255, Math.max(0, Math.floor(((luma[i]! - black) * 255 + (white - black) / 2) / (white - black))));
    }
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const index = y * w + x;
        const old = work[index]!;
        const next = old < 128 ? 0 : 255;
        if (next === 0) setDot(bitmap, x, y, true);
        const error = old - next;
        if (x + 1 < w) work[index + 1]! += (error * 7) >> 4;
        if (y + 1 < h) {
          if (x > 0) work[index + w - 1]! += (error * 3) >> 4;
          work[index + w]! += (error * 5) >> 4;
          if (x + 1 < w) work[index + w + 1]! += error >> 4;
        }
      }
    }
  }
  return bitmap;
}

/** Rows an image has once it is `width` dots wide. The same formula as the layout's Image_Layouter. */
export const imageRowsAt = (width: number, image: Pick<ImageData, "width" | "height">): number =>
  Math.max(1, Math.round((width * image.height) / image.width));

/** The whole image as dots, `width` dots wide. */
export function convertImage(image: ImageData, width: number): Result<{ bitmap: Bitmap; kind: ImageKind }> {
  const decoded = decodeImage(image);
  if (!decoded.ok) return decoded;
  const rows = imageRowsAt(width, image);
  const resampled = resampleLuma(decoded.luma, decoded.width, decoded.height, width, rows);
  const kind = classifyImage(resampled);
  return { ok: true, bitmap: lumaToDots(resampled, width, rows, kind), kind };
}

/** Finished whole-image Bitmaps for one render call, so every band of an image reads from the same dots. */
export type ImageCache = Map<ImageData, Map<number, Bitmap>>;

/** Draws the rows `offsetY` to `offsetY + height` of the image into the item's box. */
export function drawImageItem(target: Bitmap, item: PlacedItem, cache: ImageCache): { ok: true } | Failure {
  const image = item.image;
  if (image === undefined) return fail("image-decode-failed", "The image item has no picture.");
  let widths = cache.get(image);
  if (widths === undefined) {
    widths = new Map();
    cache.set(image, widths);
  }
  let whole = widths.get(item.width);
  if (whole === undefined) {
    const converted = convertImage(image, item.width);
    if (!converted.ok) return converted;
    whole = converted.bitmap;
    widths.set(item.width, whole);
  }
  const offsetY = item.offsetY ?? 0;
  if (offsetY < 0 || offsetY + item.height > whole.height) {
    return fail(
      "image-size-mismatch",
      `The image item asks for rows ${offsetY} to ${offsetY + item.height}, but the image is ${whole.height} rows tall at width ${item.width}.`,
    );
  }
  for (let y = 0; y < item.height; y++) {
    for (let x = 0; x < item.width; x++) {
      const dotIsInk = ((whole.data[(offsetY + y) * Math.ceil(whole.width / 8) + (x >> 3)]! >> (7 - (x & 7))) & 1) === 1;
      if (dotIsInk) setDot(target, item.x + x, item.y + y, true);
    }
  }
  return { ok: true };
}
