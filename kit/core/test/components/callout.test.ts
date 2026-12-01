import { describe, expect, it } from "vitest";
import { callout } from "../../src/components/callout.js";
import { describeComponent } from "./describeComponent.js";
import { halloweenSkinData, pageOf, readingTextOf, rowsOf } from "./helpers.js";

describeComponent(callout);

describe("callout examples (Requirements 11.2 to 11.4)", () => {
  it("has a rule row, an optional label row, the text rows and a rule row, in that order", () => {
    for (const [width, columns] of [[384, 32], [576, 48]] as const) {
      const rule = `+${"-".repeat(columns - 2)}+`;
      const withLabel = rowsOf(pageOf(callout, { label: "Tip", text: "Mind the step" }, width));
      expect(withLabel).toHaveLength(4);
      expect(withLabel[0]).toBe(rule);
      expect(withLabel[1]!.trimEnd()).toBe("Tip");
      expect(withLabel[2]!.trimEnd()).toBe(" Mind the step");
      expect(withLabel[3]).toBe(rule);
      const without = rowsOf(pageOf(callout, { text: "Mind the step" }, width));
      expect(without).toHaveLength(3);
      expect(without[0]).toBe(rule);
      expect(without[2]).toBe(rule);
    }
  });

  it("uses the skin's corner and rule marks", () => {
    const rows = rowsOf(pageOf(callout, { text: "Mind the step" }, 384, halloweenSkinData));
    expect(rows[0]).toBe(`#${"=".repeat(30)}#`);
  });

  it("keeps every word of a 400 character text at 384 dots, set in by one cell", () => {
    const text = "abcde ".repeat(70).slice(0, 400);
    expect(Array.from(text)).toHaveLength(400);
    const page = pageOf(callout, { text }, 384);
    expect(readingTextOf(page)).toContain(text.replace(/\s/g, ""));
    const rows = rowsOf(page);
    for (const row of rows.slice(1, -1)) expect(row[0]).toBe(" ");
  });
});
