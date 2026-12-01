import { describe, expect, it } from "vitest";
import { barChart } from "../../src/components/barChart.js";
import { describeComponent, TEST_WIDTHS } from "./describeComponent.js";
import { halloweenSkinData, pageOf, rowsOf } from "./helpers.js";

describeComponent(barChart);

const bars = (page: ReturnType<typeof pageOf>) =>
  page.placedItems.filter((item) => item.kind === "bar").sort((a, b) => a.y - b.y);

describe("barChart examples (Requirements 16.2 to 16.4)", () => {
  const items = [
    { label: "Mon", value: 4 },
    { label: "Tue", value: 8 },
    { label: "Wed", value: 0 },
  ];

  it("has bars in the order of the items, the widest for Tue and width 0 for Wed", () => {
    const found = bars(pageOf(barChart, { items }, 384));
    expect(found.map((bar) => bar.value)).toEqual([4, 8, 0]);
    expect(found[1]!.width).toBeGreaterThan(found[0]!.width);
    expect(found[0]!.width).toBe(Math.round(found[1]!.width / 2));
    expect(found[2]!.width).toBe(0);
  });

  it("makes no bar wider than 156 dots at 384, 512 and 576 dots, in both skins", () => {
    for (const skin of [undefined, halloweenSkinData]) {
      for (const width of TEST_WIDTHS) {
        const widest = Math.max(...bars(pageOf(barChart, { items: [{ label: "A", value: 1_000_000 }, { label: "B", value: 3 }] }, width, skin)).map((bar) => bar.width));
        // 512 dots is not a whole number of cells, so its room is rounded down to 152 dots.
        expect(widest, `${width}`).toBe(width === 512 ? 152 : 156);
      }
    }
  });

  it("lists the items in the table and the bars in the same order", () => {
    const page = pageOf(barChart, { title: "Days", items }, 384);
    const rows = rowsOf(page);
    expect(rows[0]!.trimEnd()).toBe("Days");
    const listed = rows.slice(1, 4).map((row) => row.trim().split(/\s+/));
    expect(listed).toEqual([["Mon", "4"], ["Tue", "8"], ["Wed", "0"]]);
    expect(bars(page).map((bar) => bar.y)).toEqual([...bars(page).map((bar) => bar.y)].sort((a, b) => a - b));
    expect(bars(page)).toHaveLength(3);
    expect(rows[rows.length - 1]!.trim()).toBe("-".repeat(13));
  });
});
