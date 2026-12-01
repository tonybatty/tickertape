import { encode } from "fast-png";
import type { ImageData } from "../../src/types.js";

type Depth = 1 | 2 | 4 | 8 | 16;

export interface PngSpec {
  width: number;
  height: number;
  data: Uint8Array | Uint16Array;
  depth?: Depth;
  channels?: number;
  palette?: number[][];
}

const toBase64 = (bytes: Uint8Array): string => Buffer.from(bytes).toString("base64");

/** Builds an ImageData whose `data` is a PNG made by fast-png. */
export function pngImage(spec: PngSpec): ImageData {
  const bytes = encode({
    width: spec.width,
    height: spec.height,
    data: spec.data,
    depth: spec.depth ?? 8,
    channels: spec.channels ?? 1,
    ...(spec.palette === undefined ? {} : { palette: spec.palette }),
  });
  return { data: toBase64(bytes), width: spec.width, height: spec.height, byteSize: bytes.length };
}

/** An 8-bit greyscale image from a function of the pixel position. */
export function greyImage(width: number, height: number, value: (x: number, y: number) => number): ImageData {
  const data = new Uint8Array(width * height);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) data[y * width + x] = value(x, y);
  return pngImage({ width, height, data });
}

/** An 8-bit greyscale image from a flat list of pixels. */
export function greyFromPixels(width: number, height: number, pixels: readonly number[]): ImageData {
  return greyImage(width, height, (x, y) => pixels[y * width + x]!);
}
