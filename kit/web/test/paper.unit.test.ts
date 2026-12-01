import { PROFILE_80MM, createBitmap, diffBitmaps, escposDriver, setDot, tearLineBitmap } from "@tickertape/core";
import { describe, expect, test } from "vitest";
import { bitmapToRgba, paperFromBytes } from "../src/index.js";
import { escposProfile } from "./arbitraries.js";

describe("paperFromBytes examples", () => {
  const bitmap = createBitmap(576, 100);
  for (let y = 0; y < 100; y++) setDot(bitmap, y, y, true);

  test("a job cut in the middle of a Band gives the whole rows sent", () => {
    const profile = escposProfile(PROFILE_80MM, 576, 255, []);
    const bytes = escposDriver.encode({ receipts: [bitmap] }, profile);
    if (!bytes.ok) throw new Error("encode failed");
    // ESC @ (2), Band header (8), then 72 bytes a row. Three and a half rows.
    const paper = paperFromBytes(bytes.outputs[0]!, 2 + 8 + 72 * 3 + 36, profile);
    expect(paper.ok && paper.bitmap?.height).toBe(3);
  });

  test("a job with a full cutter that has not reached its cut still decodes", () => {
    const profile = escposProfile(PROFILE_80MM, 576, 255, []);
    const bytes = escposDriver.encode({ receipts: [bitmap] }, profile);
    if (!bytes.ok) throw new Error("encode failed");
    const whole = bytes.outputs[0]!;
    const paper = paperFromBytes(whole, whole.length - 3, profile);
    expect(paper.ok && paper.bitmap?.height).toBe(100);
    // One byte of the cut is not a command yet.
    const part = paperFromBytes(whole, whole.length - 1, profile);
    expect(part.ok && part.bitmap?.height).toBe(100);
  });

  test("a job with no cutter ends with the tear line rows", () => {
    const profile = escposProfile(PROFILE_80MM, 576, 255, [], "none");
    const bytes = escposDriver.encode({ receipts: [bitmap] }, profile);
    if (!bytes.ok) throw new Error("encode failed");
    const whole = bytes.outputs[0]!;
    const paper = paperFromBytes(whole, whole.length, profile);
    const tear = tearLineBitmap(576);
    expect(paper.ok && paper.bitmap?.height).toBe(100 + tear.height);
    if (!paper.ok || paper.bitmap === null) return;
    const last = { width: 576, height: tear.height, data: paper.bitmap.data.slice(100 * 72) };
    expect(diffBitmaps(last, tear).equal).toBe(true);
  });

  test("a failure names the offset of the bad byte", () => {
    const profile = escposProfile(PROFILE_80MM, 576, 255, []);
    const paper = paperFromBytes(Uint8Array.from([0x1b, 0x40, 0x00, 0x01, 0x02]), 5, profile);
    expect(paper.ok).toBe(false);
    if (!paper.ok) expect(paper.error).toMatchObject({ code: "malformed-escpos", offset: 2 });
  });

  test("bitmapToRgba gives black ink and white paper, all opaque", () => {
    const small = createBitmap(8, 2);
    setDot(small, 0, 0, true);
    const rgba = bitmapToRgba(small, 1);
    expect(rgba.length).toBe(8 * 4);
    expect([...rgba.slice(0, 4)]).toEqual([0, 0, 0, 255]);
    expect([...rgba.slice(4, 8)]).toEqual([255, 255, 255, 255]);
  });
});
