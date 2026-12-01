import { describe, expect, it } from "vitest";
import type { Page, PlacedItem, PrinterProfile } from "../../src/layout/types.js";
import { getDot } from "../../src/raster/bitmap.js";
import { bodyFont, smallFont } from "../../src/raster/fonts/faces.js";
import { render } from "../../src/raster/render.js";

const profile: PrinterProfile = { paperWidth: 384, dotsPerMm: 8, cutterMm: 5, bandLimit: 255, printHeadWidth: 384, font: bodyFont };

/** A Page 100 dots long holding `items`. */
const pageOf = (...items: PlacedItem[]): Page => ({
  placedItems: items,
  partSpans: [],
  totalLengthMm: 100 / 8,
  plainText: "",
  layoutReport: [],
});

const inkIn = (bitmap: { width: number; height: number; data: Uint8Array }, x0: number, y0: number, w: number, h: number): number => {
  let ink = 0;
  for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) ink += getDot(bitmap as never, x, y);
  return ink;
};

describe("render errors", () => {
  it("returns unknown-font for a 10 by 20 font", () => {
    const result = render(pageOf(), { ...profile, font: { characters: new Set(["a"]), cellWidth: 10, lineHeight: 20 } });
    expect(result).toMatchObject({ ok: false, error: { code: "unknown-font" } });
  });

  it("returns invalid-profile carrying the field", () => {
    const result = render(pageOf(), { ...profile, paperWidth: 100 });
    expect(result).toMatchObject({ ok: false, error: { code: "invalid-profile", field: "paperWidth" } });
  });

  it("returns item-out-of-bounds naming the item index and does not crop", () => {
    const result = render(
      pageOf({ kind: "bar", x: 0, y: 0, width: 5, height: 5 }, { kind: "bar", x: 380, y: 0, width: 10, height: 5 }),
      profile,
    );
    expect(result).toMatchObject({ ok: false, error: { code: "item-out-of-bounds" } });
    if (!result.ok) expect(result.error.message).toContain("Item 1");
  });

  it("returns unsupported-glyph for a character the face lacks, naming the character", () => {
    const result = render(pageOf({ kind: "text", x: 0, y: 0, width: 24, height: 24, text: "A\u{1F600}" }), profile);
    expect(result).toMatchObject({ ok: false, error: { code: "unsupported-glyph" } });
    if (!result.ok) expect(result.error.message).toContain("\u{1F600}");
  });

  it("returns invalid-bitmap, with a clear message, for a Page with no length", () => {
    const result = render({ ...pageOf(), totalLengthMm: 0 }, profile);
    expect(result).toMatchObject({ ok: false, error: { code: "invalid-bitmap" } });
    if (!result.ok) expect(result.error.message).toContain("no length");
  });
});

describe("drawing each item kind", () => {
  it("draws bars and rules as solid rectangles", () => {
    const result = render(
      pageOf({ kind: "bar", x: 10, y: 4, width: 20, height: 6, value: 1 }, { kind: "rule", x: 0, y: 50, width: 384, height: 2 }),
      profile,
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(inkIn(result.bitmap, 10, 4, 20, 6)).toBe(120);
    expect(inkIn(result.bitmap, 0, 50, 384, 2)).toBe(768);
    expect(inkIn(result.bitmap, 0, 0, 384, 100)).toBe(120 + 768);
  });

  it("draws nothing for a cut item", () => {
    const result = render(pageOf({ kind: "cut", x: 0, y: 60, width: 384, height: 40 }), profile);
    expect(result.ok && result.bitmap.data.every((b) => b === 0)).toBe(true);
  });

  it("draws bold text with more ink than regular text, in both faces", () => {
    for (const font of [bodyFont, smallFont]) {
      const item = (bold: boolean): PlacedItem => ({ kind: "text", x: 0, y: 0, width: font.cellWidth * 5, height: font.lineHeight, text: "Mmmmm", bold });
      const plain = render(pageOf(item(false)), { ...profile, font });
      const heavy = render(pageOf(item(true)), { ...profile, font });
      expect(plain.ok && heavy.ok).toBe(true);
      if (plain.ok && heavy.ok) {
        const count = (b: typeof plain.bitmap) => inkIn(b, 0, 0, b.width, b.height);
        expect(count(heavy.bitmap)).toBeGreaterThan(count(plain.bitmap));
      }
    }
  });

  it("draws text from the item's x and y, one cell per code point", () => {
    const result = render(pageOf({ kind: "text", x: 24, y: 30, width: 36, height: 24, text: "ab\u00e9" }), profile);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(inkIn(result.bitmap, 0, 0, 24, 100)).toBe(0);
    expect(inkIn(result.bitmap, 24, 30, 36, 24)).toBeGreaterThan(0);
    expect(inkIn(result.bitmap, 60, 0, 324, 100)).toBe(0);
  });
});
