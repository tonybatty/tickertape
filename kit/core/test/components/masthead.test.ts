import { describe, expect, it } from "vitest";
import { masthead } from "../../src/components/masthead.js";
import { describeComponent } from "./describeComponent.js";
import { halloweenSkinData, pageOf, rowsOf, textItems } from "./helpers.js";

describeComponent(masthead);

describe("masthead examples (Requirements 8.2 to 8.5)", () => {
  const options = { title: "The Evening Post", tagline: "Printed fresh for you" };

  it("is 5 Rows at 384 and at 576 dots, with the title centred", () => {
    for (const [width, columns] of [[384, 32], [576, 48]] as const) {
      const page = pageOf(masthead, options, width);
      const rows = rowsOf(page);
      expect(rows, `${width}`).toHaveLength(5);
      expect(rows[1]!.indexOf("The Evening Post")).toBe(Math.floor((columns - 16) / 2));
      expect(rows[2]!.indexOf("Printed fresh for you")).toBe(Math.floor((columns - 21) / 2));
      expect(rows[0]!.trim().startsWith("-*-")).toBe(true);
      expect(rows[3]!).toBe("=".repeat(columns));
    }
  });

  it("wraps a long title at 384 dots and fits it on one line at 576 dots, never taller", () => {
    const long = { title: "The Evening Post and Weekly Gazette Now" };
    const narrow = pageOf(masthead, long, 384);
    const wide = pageOf(masthead, long, 576);
    expect(rowsOf(narrow).length).toBeGreaterThan(rowsOf(wide).length);
    expect(wide.totalLengthMm).toBeLessThanOrEqual(narrow.totalLengthMm);
    expect(rowsOf(wide)[1]).toContain("The Evening Post and Weekly Gazette Now");
    // A title that wraps is set at the left.
    expect(rowsOf(narrow)[1]!.startsWith("The ")).toBe(true);
  });

  it("sets the title in upper case and bold in the Halloween skin", () => {
    const page = pageOf(masthead, options, 384, halloweenSkinData);
    expect(rowsOf(page)[1]).toContain("THE EVENING POST");
    expect(textItems(page).find((item) => item.text?.includes("THE EVENING POST"))?.bold).toBe(true);
  });
});
