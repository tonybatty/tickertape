import { describe, expect, it } from "vitest";
import { badge } from "../../src/components/badge.js";
import { describeComponent, TEST_WIDTHS } from "./describeComponent.js";
import { halloweenSkinData, pageOf, rowsOf } from "./helpers.js";

describeComponent(badge);

describe("badge examples (Requirements 10.2 to 10.4)", () => {
  it("sets the badge at the left, the middle and the right edge, at 384 and 576 dots", () => {
    for (const [width, columns] of [[384, 32], [576, 48]] as const) {
      const size = "Ghost story".length + 4;
      const at = (align: string) => rowsOf(pageOf(badge, { text: "Ghost story", align }, width))[0]!;
      expect(at("left").startsWith("[ Ghost story ]")).toBe(true);
      const centre = at("centre");
      expect(centre.indexOf("[")).toBe(Math.floor((columns - size) / 2));
      expect(centre.trimEnd().endsWith("]")).toBe(true);
      expect(at("right")).toHaveLength(columns);
      expect(at("right").endsWith("[ Ghost story ]")).toBe(true);
      expect(rowsOf(pageOf(badge, { text: "Ghost story" }, width))[0]).toBe(at("left"));
    }
  });

  it("is the same width and height at 384, 512 and 576 dots, whatever the alignment", () => {
    for (const align of ["left", "centre", "right"]) {
      const boxes = TEST_WIDTHS.map((width) => {
        const items = pageOf(badge, { text: "Ghost story", align }, width).placedItems;
        const left = Math.min(...items.map((item) => item.x));
        return { width: Math.max(...items.map((item) => item.x + item.width)) - left, height: Math.max(...items.map((item) => item.y + item.height)) };
      });
      expect(new Set(boxes.map((box) => box.width)).size, align).toBe(1);
      expect(new Set(boxes.map((box) => box.height)).size, align).toBe(1);
    }
  });

  it("fits the largest text of 24 characters on one line at 384 dots", () => {
    for (const skin of [undefined, halloweenSkinData]) {
      expect(rowsOf(pageOf(badge, { text: "W".repeat(24), align: "right" }, 384, skin))).toHaveLength(1);
    }
  });
});
