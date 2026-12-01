import { describe, expect, it } from "vitest";
import {
  blit,
  checkBitmap,
  createBitmap,
  diffBitmaps,
  fillRect,
  getDot,
  invertRect,
  setDot,
} from "../../src/raster/bitmap.js";

describe("Bitmap", () => {
  it("createBitmap makes an all-paper Bitmap with padded rows", () => {
    const b = createBitmap(10, 3);
    expect(b.data.length).toBe(6);
    expect(b.data.every((byte) => byte === 0)).toBe(true);
    expect(checkBitmap(b).ok).toBe(true);
  });

  it("stores the first dot in the most significant bit", () => {
    const b = createBitmap(8, 1);
    setDot(b, 0, 0, true);
    expect(b.data[0]).toBe(0x80);
    setDot(b, 7, 0, true);
    expect(b.data[0]).toBe(0x81);
  });

  it("keeps padding bits at 0 after every write", () => {
    const b = createBitmap(10, 2);
    fillRect(b, -5, -5, 100, 100, true);
    expect(checkBitmap(b).ok).toBe(true);
    expect(b.data[1]).toBe(0xc0);
    invertRect(b, 0, 0, 100, 100);
    expect(checkBitmap(b).ok).toBe(true);
    expect(b.data.every((byte) => byte === 0)).toBe(true);
  });

  it("reads outside the Bitmap as paper and ignores writes outside it", () => {
    const b = createBitmap(4, 4);
    setDot(b, -1, 0, true);
    setDot(b, 4, 0, true);
    setDot(b, 0, 4, true);
    expect(b.data.every((byte) => byte === 0)).toBe(true);
    fillRect(b, 0, 0, 4, 4, true);
    expect(getDot(b, -1, 0)).toBe(0);
    expect(getDot(b, 4, 3)).toBe(0);
    expect(getDot(b, 3, 3)).toBe(1);
  });

  it("checkBitmap names a bad width, a bad height, a wrong length and a set padding bit", () => {
    const good = createBitmap(10, 2);
    expect(checkBitmap({ ...good, width: 0 })).toMatchObject({ ok: false, error: { code: "invalid-bitmap" } });
    const messages = [
      checkBitmap({ ...good, width: 1.5 }),
      checkBitmap({ ...good, height: -1 }),
      checkBitmap({ ...good, data: new Uint8Array(3) }),
      checkBitmap({ ...good, data: new Uint8Array([0, 1, 0, 0]) }),
    ].map((r) => (r.ok ? "" : r.error.message));
    expect(messages[0]).toMatch(/width/);
    expect(messages[1]).toMatch(/height/);
    expect(messages[2]).toMatch(/bytes/);
    expect(messages[3]).toMatch(/padding/);
  });

  it("blit ORs the source in and clips at the edges", () => {
    const target = createBitmap(4, 4);
    setDot(target, 0, 0, true);
    const source = createBitmap(3, 3);
    fillRect(source, 0, 0, 3, 3, true);
    blit(target, source, 2, 2);
    expect(getDot(target, 0, 0)).toBe(1);
    expect(getDot(target, 3, 3)).toBe(1);
    expect(getDot(target, 1, 1)).toBe(0);
    expect(checkBitmap(target).ok).toBe(true);
    // Paper in the source leaves the target alone.
    blit(target, createBitmap(4, 4), 0, 0);
    expect(getDot(target, 0, 0)).toBe(1);
  });

  it("invertRect twice restores the Bitmap", () => {
    const b = createBitmap(9, 5);
    setDot(b, 3, 2, true);
    const before = Uint8Array.from(b.data);
    invertRect(b, 1, 1, 5, 3);
    expect(b.data).not.toEqual(before);
    invertRect(b, 1, 1, 5, 3);
    expect(b.data).toEqual(before);
  });

  it("diffBitmaps handles equal, unequal and different-size Bitmaps", () => {
    const a = createBitmap(5, 5);
    const b = createBitmap(5, 5);
    expect(diffBitmaps(a, b)).toEqual({ equal: true, differing: 0 });
    setDot(b, 3, 1, true);
    setDot(b, 0, 4, true);
    expect(diffBitmaps(a, b)).toEqual({ equal: false, differing: 2, first: { x: 3, y: 1 } });
    expect(diffBitmaps(a, createBitmap(6, 5))).toEqual({
      equal: false,
      differing: 0,
      sizes: { a: [5, 5], b: [6, 5] },
    });
  });
});
