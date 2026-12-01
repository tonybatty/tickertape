import { describe, expect, it } from "vitest";
import { splitIntoBands } from "../../src/layout/image.js";
import { createBitmap, diffBitmaps, getDot } from "../../src/raster/bitmap.js";
import { drawQrItem } from "../../src/raster/qr.js";
import { qrItem, readQr } from "./qr.helpers.js";

function draw(data: string, moduleDots: number) {
  const item = qrItem(data, moduleDots);
  const bitmap = createBitmap(item.width, item.height);
  expect(drawQrItem(bitmap, item)).toEqual({ ok: true });
  return { item, bitmap };
}

describe("QR drawing (Requirements 6.1 to 6.4)", () => {
  for (const [label, text] of [
    ["ASCII", "https://example.com/pay?id=12345"],
    ["currency and accents", "£12.50 €9 café"],
    ["CJK", "领收据 レシート 영수증"],
  ] as const) {
    for (const moduleDots of [1, 2, 4]) {
      it(`reads back ${label} at ${moduleDots} dots per module`, () => {
        expect(readQr(draw(text, moduleDots).bitmap, Math.ceil(4 / moduleDots))).toBe(text);
      });
    }
  }

  it("keeps the quiet zone as paper and sizes the symbol as (modules + 8) * moduleDots", () => {
    const { item, bitmap } = draw("hello", 3);
    expect(bitmap.width).toBe((item.modules! + 8) * 3);
    expect(bitmap.height).toBe(bitmap.width);
    const quiet = 4 * 3;
    for (let y = 0; y < bitmap.height; y++) {
      for (let x = 0; x < bitmap.width; x++) {
        const inQuiet = x < quiet || y < quiet || x >= bitmap.width - quiet || y >= bitmap.height - quiet;
        if (inQuiet) expect(getDot(bitmap, x, y)).toBe(0);
      }
    }
    // The finder pattern starts at the first module after the quiet zone: a dark corner.
    expect(getDot(bitmap, quiet, quiet)).toBe(1);
  });

  it("joins bands of one code into the same dots as the whole code", () => {
    const whole = draw("Banded code with some text in it", 2);
    const target = createBitmap(whole.item.width, whole.item.height);
    for (const { offset, size } of splitIntoBands(whole.item.height, 17)) {
      const item = { ...whole.item, y: offset, height: size, offsetY: offset };
      expect(drawQrItem(target, item).ok).toBe(true);
    }
    expect(diffBitmaps(target, whole.bitmap).equal).toBe(true);
  });

  it("draws at the item's x and y", () => {
    const base = qrItem("at an offset", 2);
    const target = createBitmap(base.width + 20, base.height + 10);
    expect(drawQrItem(target, { ...base, x: 12, y: 5 }).ok).toBe(true);
    expect(getDot(target, 12 + 8, 5 + 8)).toBe(1);
    expect(getDot(target, 0, 0)).toBe(0);
  });
});
