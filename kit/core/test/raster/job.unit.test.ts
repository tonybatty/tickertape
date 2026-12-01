import { describe, expect, it } from "vitest";
import { createBitmap } from "../../src/raster/bitmap.js";
import { checkJob } from "../../src/raster/driver.js";

describe("checkJob (Requirements 11.1, 11.2)", () => {
  it("returns empty-job for no receipt", () => {
    expect(checkJob({ receipts: [] })).toMatchObject({ ok: false, error: { code: "empty-job" } });
  });

  it("returns invalid-bitmap with the receipt index for a bad Bitmap", () => {
    const bad = { ...createBitmap(8, 2), data: new Uint8Array(1) };
    const result = checkJob({ receipts: [createBitmap(8, 2), bad] });
    expect(result).toMatchObject({ ok: false, error: { code: "invalid-bitmap", receiptIndex: 1 } });
  });

  it("accepts a job of good Bitmaps", () => {
    expect(checkJob({ receipts: [createBitmap(8, 2), createBitmap(16, 1)] })).toEqual({ ok: true });
  });
});
