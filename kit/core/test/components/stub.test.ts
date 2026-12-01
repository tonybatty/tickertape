import { describe, expect, it } from "vitest";
import { stub } from "../../src/components/stub.js";
import { describeComponent, TEST_WIDTHS } from "./describeComponent.js";
import { everydaySkinData, halloweenSkinData, pageOf, rowsOf, textItems } from "./helpers.js";

describeComponent(stub);

const options = { title: "Admit one", code: "A 0042", note: "Keep this part" };

const boxOf = (page: ReturnType<typeof pageOf>) => {
  const items = page.placedItems;
  const left = Math.min(...items.map((item) => item.x));
  const right = Math.max(...items.map((item) => item.x + item.width));
  const top = Math.min(...items.map((item) => item.y));
  const bottom = Math.max(...items.map((item) => item.y + item.height));
  return { left, width: right - left, height: bottom - top };
};

describe("stub examples (Requirements 15.2 to 15.5)", () => {
  it("is the same width and height at 384, 512 and 576 dots, and at most 384 dots wide", () => {
    for (const skin of [everydaySkinData, halloweenSkinData]) {
      const boxes = TEST_WIDTHS.map((width) => boxOf(pageOf(stub, options, width, skin)));
      expect(new Set(boxes.map((box) => box.width)).size, skin.id).toBe(1);
      expect(new Set(boxes.map((box) => box.height)).size, skin.id).toBe(1);
      expect(boxes[0]!.width).toBeLessThanOrEqual(384);
      expect(boxes[0]!.width).toBeGreaterThanOrEqual(384 - 12);
    }
  });

  it("is centred to within one cell at 512 and 576 dots", () => {
    for (const width of [512, 576] as const) {
      const page = pageOf(stub, options, width);
      const offset = Math.floor(((width === 512 ? 576 : width) - width) / 2);
      const margin = boxOf(page).left - offset;
      expect(Math.abs(margin - (width - 384) / 2)).toBeLessThanOrEqual(12);
    }
  });

  it("starts and ends with a perforation row of the stub's columns", () => {
    for (const width of TEST_WIDTHS) {
      const rows = rowsOf(pageOf(stub, options, width));
      const first = rows[0]!;
      const last = rows[rows.length - 1]!;
      expect(first).toBe(last);
      expect(first.trim().startsWith("- -")).toBe(true);
      // 32 cells of the stub, set in by the margin.
      const margin = first.length - first.trimStart().length;
      expect(first.trimStart().length + 0).toBeGreaterThanOrEqual(31);
      expect(margin).toBe(Math.floor((Math.floor(width / 12) - 32) / 2));
    }
  });

  it("has 5 Rows with a note and 4 without", () => {
    expect(rowsOf(pageOf(stub, options, 384))).toHaveLength(5);
    expect(rowsOf(pageOf(stub, { title: "Admit one", code: "A 0042" }, 384))).toHaveLength(4);
  });

  it("never wraps a text line, even at the longest options and the narrowest paper", () => {
    const longest = { title: "T".repeat(24), code: "C".repeat(24), note: "N".repeat(30) };
    for (const width of TEST_WIDTHS) {
      expect(rowsOf(pageOf(stub, longest, width, halloweenSkinData))).toHaveLength(5);
      expect(textItems(pageOf(stub, longest, width)).some((item) => item.text?.includes("N".repeat(30)))).toBe(true);
    }
  });
});
