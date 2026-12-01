import qrcode from "qrcode-generator";
import { decode, encode } from "fast-png";
import jsQR from "jsqr";
import { describe, expect, it } from "vitest";

// Smoke test for the three libraries the raster-encoding spec relies on (Requirements 18.1, 18.2).
describe("raster dependencies", () => {
  it("qrcode-generator makes a version 1 code at level L in byte mode", () => {
    const code = qrcode(1, "L");
    code.addData("hello", "Byte");
    code.make();
    expect(code.getModuleCount()).toBe(21);
  });

  it("fast-png writes and reads a 2 by 2 greyscale PNG", () => {
    const png = encode({ width: 2, height: 2, data: new Uint8Array([0, 255, 255, 0]), depth: 8, channels: 1 });
    const back = decode(png);
    expect([back.width, back.height, back.channels, back.depth]).toEqual([2, 2, 1, 8]);
    expect(Array.from(back.data as Uint8Array)).toEqual([0, 255, 255, 0]);
  });

  it("jsqr returns null for a blank buffer", () => {
    const blank = new Uint8ClampedArray(21 * 21 * 4).fill(255);
    expect(jsQR(blank, 21, 21)).toBeNull();
  });
});
