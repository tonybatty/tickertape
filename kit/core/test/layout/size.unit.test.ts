import { describe, expect, it } from "vitest";
import { layout } from "../../src/layout/layout.js";
import { standardRegistry } from "../../src/parts/index.js";
import { bodyFont } from "../../src/raster/fonts/faces.js";
import { validate } from "../../src/validate/index.js";
import { CURRENT_VERSION } from "../../src/version.js";
import type { ReceiptDocument } from "../../src/types.js";
import { profileOf } from "./layout.helpers.js";

const line = (text: string, size?: number) => ({
  name: "textLine",
  text: [{ text, bold: false }],
  ...(size === undefined ? {} : { size }),
});
const doc = (...parts: unknown[]) => ({ version: CURRENT_VERSION, parts }) as unknown as ReceiptDocument;
const pageAt = (width: number, ...parts: unknown[]) => {
  const result = layout(doc(...parts), profileOf(width, { font: bodyFont }));
  if (!result.ok) throw new Error(result.message);
  return result.page;
};

describe("size on textLine (Requirements 1.1 to 1.9)", () => {
  it("Hello at size 2 is one item 120 wide and 48 tall with scale 2", () => {
    const page = pageAt(384, line("Hello", 2));
    const items = page.placedItems.filter((item) => item.kind === "text");
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({ width: 120, height: 48, scale: 2, text: "Hello" });
    expect(page.plainText.trim()).toBe("Hello");
  });

  it("holds 16 characters a line at 384 dots and 24 at 576", () => {
    for (const [width, columns] of [[384, 16], [576, 24]] as const) {
      const page = pageAt(width, line("x".repeat(columns * 2), 2));
      const texts = page.placedItems.filter((item) => item.kind === "text");
      expect(texts.map((item) => item.text?.length)).toEqual([columns, columns]);
    }
  });

  it("gives size 1 and absent size items with no scale key", () => {
    for (const part of [line("Hello", 1), line("Hello")]) {
      for (const item of pageAt(384, part).placedItems) expect("scale" in item).toBe(false);
    }
  });

  it("validates size: 1 and 2 pass, 0, 3 and 1.5 fail at the size path", () => {
    for (const size of [1, 2]) expect(validate(doc(line("a", size)), standardRegistry).ok).toBe(true);
    for (const size of [0, 3, 1.5]) {
      const result = validate(doc(line("a", size)), standardRegistry);
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.errors.some((error) => error.path.includes("size"))).toBe(true);
    }
  });
});
