import { describe, expect, it } from "vitest";
import { getDot } from "../../src/raster/bitmap.js";
import {
  classifyImage,
  convertImage,
  decodeImage,
  resampleLuma,
  type ImageKind,
} from "../../src/raster/image.js";
import { greyImage, pngImage } from "./png.helpers.js";

const lumaOf = (image: Parameters<typeof decodeImage>[0]) => {
  const result = decodeImage(image);
  if (!result.ok) throw new Error(result.error.message);
  return Array.from(result.luma);
};

describe("decoding (Requirements 5.1, 5.2, 5.3)", () => {
  it("reads 1-bit grey", () => {
    // Row bits 0110 in the top bits of one byte.
    const image = pngImage({ width: 4, height: 1, data: new Uint8Array([0b01100000]), depth: 1 });
    expect(lumaOf(image)).toEqual([0, 255, 255, 0]);
  });

  it("reads 2-bit grey scaled to 0 to 255", () => {
    const image = pngImage({ width: 4, height: 1, data: new Uint8Array([0b00011011]), depth: 2 });
    expect(lumaOf(image)).toEqual([0, 85, 170, 255]);
  });

  it("reads 8-bit grey and 16-bit grey", () => {
    expect(lumaOf(pngImage({ width: 2, height: 1, data: new Uint8Array([7, 200]) }))).toEqual([7, 200]);
    expect(lumaOf(pngImage({ width: 2, height: 1, data: new Uint16Array([0, 65535]), depth: 16 }))).toEqual([0, 255]);
  });

  it("blends grey with alpha over white", () => {
    const image = pngImage({ width: 2, height: 1, data: new Uint8Array([0, 255, 0, 0]), channels: 2 });
    // Black at full alpha, then black at no alpha, which is white.
    expect(lumaOf(image)).toEqual([0, 255]);
    const half = pngImage({ width: 1, height: 1, data: new Uint8Array([0, 128]), channels: 2 });
    expect(lumaOf(half)[0]).toBe(127);
  });

  it("reads RGB with the luma weights", () => {
    const image = pngImage({ width: 3, height: 1, data: new Uint8Array([255, 0, 0, 0, 255, 0, 0, 0, 255]), channels: 3 });
    expect(lumaOf(image)).toEqual([76, 150, 29]);
  });

  it("blends RGBA over white", () => {
    const image = pngImage({ width: 2, height: 1, data: new Uint8Array([0, 0, 0, 255, 0, 0, 0, 0]), channels: 4 });
    expect(lumaOf(image)).toEqual([0, 255]);
  });

  it("reads palette colour", () => {
    const image = pngImage({
      width: 2,
      height: 1,
      data: new Uint8Array([0, 1]),
      palette: [
        [255, 255, 255],
        [0, 0, 0],
      ],
    });
    expect(lumaOf(image)).toEqual([255, 0]);
  });

  it("returns image-decode-failed for bad base64 and for bytes that are not a PNG", () => {
    const declared = { width: 1, height: 1, byteSize: 3 };
    expect(decodeImage({ ...declared, data: "!!!not base64!!!" })).toMatchObject({ ok: false, error: { code: "image-decode-failed" } });
    expect(decodeImage({ ...declared, data: "AAAA" })).toMatchObject({ ok: false, error: { code: "image-decode-failed" } });
  });

  it("returns image-size-mismatch when the PNG is not the declared size", () => {
    const image = greyImage(4, 4, () => 0);
    expect(decodeImage({ ...image, width: 5 })).toMatchObject({ ok: false, error: { code: "image-size-mismatch" } });
    expect(decodeImage({ ...image, height: 3 })).toMatchObject({ ok: false, error: { code: "image-size-mismatch" } });
  });
});

describe("resampling (Requirement 5.4)", () => {
  it("area-averages a 2 by 2 checker down to 128", () => {
    expect(Array.from(resampleLuma(Uint8Array.from([0, 255, 255, 0]), 2, 2, 1, 1))).toEqual([128]);
  });

  it("grows by nearest neighbour without inventing greys", () => {
    const out = resampleLuma(Uint8Array.from([0, 255]), 2, 1, 4, 1);
    expect(Array.from(out)).toEqual([0, 0, 255, 255]);
  });

  it("keeps the size when it already fits", () => {
    const input = Uint8Array.from([1, 2, 3, 4, 5, 6]);
    expect(Array.from(resampleLuma(input, 3, 2, 3, 2))).toEqual(Array.from(input));
  });
});

describe("classification and conversion (Requirements 5.5, 5.6)", () => {
  const kindOf = (image: Parameters<typeof decodeImage>[0]): ImageKind => classifyImage(Uint8Array.from(lumaOf(image)));

  it("calls a uniform grey image flat", () => {
    expect(kindOf(greyImage(8, 8, () => 90))).toBe("flat");
  });

  it("calls a black and white logo lineart", () => {
    expect(kindOf(greyImage(16, 16, (x) => (x < 8 ? 0 : 255)))).toBe("lineart");
  });

  it("calls a gradient a photo", () => {
    expect(kindOf(greyImage(32, 8, (x) => x * 8))).toBe("photo");
  });

  it("calls a noisy mid-tone image a photo", () => {
    expect(kindOf(greyImage(16, 16, (x, y) => 60 + ((x * 37 + y * 91) % 120)))).toBe("photo");
  });

  it("prints a white image with no ink", () => {
    const result = convertImage(greyImage(10, 10, () => 255), 10);
    expect(result.ok && result.bitmap.data.every((b) => b === 0)).toBe(true);
  });

  it("prints a black logo on white as a clean threshold with no dither noise", () => {
    const logo = greyImage(20, 20, (x, y) => (x >= 5 && x < 15 && y >= 5 && y < 15 ? 0 : 255));
    const result = convertImage(logo, 20);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.kind).toBe("lineart");
    for (let y = 0; y < 20; y++) {
      for (let x = 0; x < 20; x++) expect(getDot(result.bitmap, x, y)).toBe(x >= 5 && x < 15 && y >= 5 && y < 15 ? 1 : 0);
    }
  });

  it("dithers a gradient so the left is lighter than the right", () => {
    const result = convertImage(greyImage(64, 8, (x) => 255 - x * 4), 64);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.kind).toBe("photo");
    const inkIn = (x0: number, x1: number): number => {
      let ink = 0;
      for (let y = 0; y < 8; y++) for (let x = x0; x < x1; x++) ink += getDot(result.bitmap, x, y);
      return ink;
    };
    expect(inkIn(0, 16)).toBeLessThan(inkIn(48, 64));
  });
});
