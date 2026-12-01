import type { Bitmap } from "@tickertape/core";
import { describe, expect, test } from "vitest";
import { canvasSurface } from "../src/dom/index.js";
import { bitmapToRgba } from "../src/index.js";

// Bug fix for browser-printing Requirement 7: a Tile painted at few rows and again at many rows
// must end with a canvas as tall as the Tile, holding every row.

function bitmapOf(width: number, height: number, seed: number): Bitmap {
  const stride = width / 8;
  const data = new Uint8Array(stride * height);
  for (let i = 0; i < data.length; i++) data[i] = (i * 37 + seed) & 0xff;
  return { width, height, data };
}

interface Put {
  width: number;
  height: number;
  data: Uint8ClampedArray;
}

// A canvas that clears its pixels when its height is set, as a real one does.
function growableDocument() {
  const canvases: { width: number; height: number; style: Record<string, string>; pixels: Uint8ClampedArray }[] = [];
  const doc = {
    createElement() {
      let height = 0;
      const canvas = {
        width: 0,
        style: {} as Record<string, string>,
        pixels: new Uint8ClampedArray(0),
        get height() {
          return height;
        },
        set height(value: number) {
          height = value;
          canvas.pixels = new Uint8ClampedArray(canvas.width * value * 4);
        },
        getContext: () => ({
          createImageData: (width: number, h: number) => ({ width, height: h, data: new Uint8ClampedArray(width * h * 4) }),
          putImageData: (image: Put, x: number, y: number) => {
            canvas.pixels.set(image.data, (y * canvas.width + x) * 4);
          },
        }),
      };
      canvases.push(canvas);
      return canvas;
    },
  };
  return { doc, canvases };
}

describe("canvasSurface growth", () => {
  test("a Tile painted at 56 rows then at 1200 rows ends with a 1200-row canvas holding every row", () => {
    const { doc, canvases } = growableDocument();
    const container = {
      clientWidth: 1200,
      appendChild: () => undefined,
      removeChild: () => undefined,
      setAttribute: () => undefined,
      removeAttribute: () => undefined,
    };
    const surface = canvasSurface(container, doc as never, 1);
    surface.begin({ widthDots: 576, marginLeftDots: 32, marginRightDots: 32 });
    const small = bitmapOf(576, 56, 3);
    const big = bitmapOf(576, 1200, 3);
    big.data.set(small.data);
    surface.paintTile(0, small, 56);
    surface.paintTile(0, big, 1200);
    const canvas = canvases[0]!;
    expect(canvas.height).toBe(1200);
    const scale = Math.floor(1200 / 640);
    expect(canvas.style.height).toBe(`${1200 * scale}px`);
    expect(canvas.style.width).toBe(`${576 * scale}px`);
    expect(Array.from(canvas.pixels)).toEqual(Array.from(bitmapToRgba(big, 1200)));
  });
});
