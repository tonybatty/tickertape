import { describe, expect, it } from "vitest";
import { createBitmap, fillRect } from "../../src/raster/bitmap.js";
import { drawText, PLAIN } from "../../src/raster/text.js";
import { bodyFace } from "../../src/raster/fonts/faces.js";
import { findInkBand } from "./inkBand.js";

describe("findInkBand (Requirement 6.3)", () => {
  it("finds a solid 160 by 8 block", () => {
    const bitmap = createBitmap(384, 40);
    fillRect(bitmap, 10, 12, 160, 8, true);
    expect(findInkBand(bitmap, 160, 8, 0.85)).toMatchObject({ x: 10 });
  });

  it("does not find a 156 by 24 block", () => {
    const bitmap = createBitmap(384, 40);
    fillRect(bitmap, 10, 5, 156, 24, true);
    expect(findInkBand(bitmap, 160, 8, 0.85)).toBeUndefined();
  });

  it("does not find a row of # characters", () => {
    const bitmap = createBitmap(384, 24);
    const drawn = drawText(bitmap, bodyFace, 0, 0, "#".repeat(32), { ...PLAIN, bold: true });
    expect(drawn.ok).toBe(true);
    expect(findInkBand(bitmap, 160, 8, 0.85)).toBeUndefined();
  });
});
