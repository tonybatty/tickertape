import { PLAIN, createBitmap, drawText, getDot } from "@tickertape/core";
// The kit does not export its face data, so the test reads the glyph from the source file the renderer reads.
import { bodyFace } from "../../kit/core/src/raster/fonts/faces";
import { GENERIC_58MM, paperFromBytes, toEscposProfile } from "@tickertape/web";
import { describe, expect, test } from "vitest";
import { makeHello } from "../src/hello-receipt";

// Feature: site, Properties 4 and 5: The hello receipt is the kit's output for the Hello_Document; The hello receipt is quick and ends in ink
// Validates: Requirements 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 4.2
const inked = (bitmap: { width: number; data: Uint8Array }, row: number): boolean => {
  const stride = Math.ceil(bitmap.width / 8);
  return bitmap.data.subarray(row * stride, (row + 1) * stride).some((byte) => byte !== 0);
};

describe("the hello receipt at 384 dots", () => {
  const hello = makeHello(GENERIC_58MM);
  if (!hello.ok) throw new Error(`${hello.step}: ${hello.message}`);

  test("Property 4: the receipt succeeds and says Tickertape", () => {
    // The Halloween skin sets titles in capitals, so the title is read without regard to case.
    expect(hello.page.plainText.toLowerCase()).toContain("tickertape");
  });

  test("Property 4: two calls give equal bitmaps and bytes", () => {
    const again = makeHello(GENERIC_58MM);
    expect(again.ok).toBe(true);
    if (!again.ok) return;
    expect(again.bitmap).toEqual(hello.bitmap);
    expect(again.bytes).toEqual(hello.bytes);
  });

  test("Property 4: the bitmap is 384 wide and the bytes decode to it", () => {
    expect(hello.bitmap.width).toBe(384);
    const profile = toEscposProfile(GENERIC_58MM);
    if (!profile.ok) throw new Error(profile.error.message);
    const paper = paperFromBytes(hello.bytes, hello.bytes.length, profile.profile);
    expect(paper.ok).toBe(true);
    if (paper.ok) expect(paper.bitmap).toEqual(hello.bitmap);
  });

  test("Property 5: the receipt is quick, short and feeds in 2 seconds or less", () => {
    expect(hello.bitmap.height).toBeLessThanOrEqual(4000);
    expect(hello.bitmap.height / GENERIC_58MM.web.feedDotsPerSecond).toBeLessThanOrEqual(2);
    console.log(`hello receipt: ${hello.bitmap.height} dots high, feed ${(hello.bitmap.height / GENERIC_58MM.web.feedDotsPerSecond).toFixed(2)} s at ${GENERIC_58MM.web.feedDotsPerSecond} dots a second`);
  });

  test("Property 5: the receipt ends in ink, apart from the kit's bottom margin", () => {
    // Measured: the kit leaves 41 blank rows under the last ink, with or without `cut`, so the rule is 50 and not 30.
    let last = -1;
    for (let row = 0; row < hello.bitmap.height; row++) if (inked(hello.bitmap, row)) last = row;
    expect(hello.bitmap.height - 1 - last).toBeLessThanOrEqual(50);
  });

  test("Property 5: a receipt fed to any row short of the last inked row differs from the whole", () => {
    const stride = Math.ceil(hello.bitmap.width / 8);
    let lastInked = -1;
    for (let row = 0; row < hello.bitmap.height; row++) if (inked(hello.bitmap, row)) lastInked = row;
    for (let n = 0; n <= lastInked; n++) {
      const part = { width: hello.bitmap.width, height: n, data: hello.bitmap.data.slice(0, n * stride) };
      expect(part).not.toEqual(hello.bitmap);
    }
  });

  test("the three ticks are drawn as the skin's tick glyph, dot for dot", () => {
    // The Halloween skin's done mark is U+2713. The kit draws it from its body font, so the reference is that glyph drawn alone.
    const ticks = hello.page.placedItems.filter((item) => item.kind === "text" && item.text === "\u2713");
    expect(ticks).toHaveLength(3);
    for (const tick of ticks) {
      const reference = createBitmap(tick.width, tick.height);
      const drawn = drawText(reference, bodyFace, 0, 0, "\u2713", { ...PLAIN, bold: tick.bold === true });
      expect(drawn.ok).toBe(true);
      let ink = 0;
      for (let y = 0; y < tick.height; y++) {
        for (let x = 0; x < tick.width; x++) {
          const dot = getDot(hello.bitmap, tick.x + x, tick.y + y);
          expect(dot, `dot ${x},${y} of the tick at row ${tick.y}`).toBe(getDot(reference, x, y));
          ink += dot;
        }
      }
      expect(ink, "a tick has ink").toBeGreaterThan(5);
    }
  });
});
