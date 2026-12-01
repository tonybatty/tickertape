import { describe, expect, it } from "vitest";
import { field } from "../../src/components/field.js";
import { describeComponent } from "./describeComponent.js";
import { halloweenSkinData, pageOf, rowsOf } from "./helpers.js";

describeComponent(field);

describe("field examples (Requirements 14.2, 14.3)", () => {
  it("puts Tea and 2.40 on one Row of exactly the columns, ending in 2.40, at 384 and 576 dots", () => {
    for (const [width, columns] of [[384, 32], [576, 48]] as const) {
      const rows = rowsOf(pageOf(field, { label: "Tea", value: "2.40" }, width));
      expect(rows).toHaveLength(1);
      expect(rows[0]).toHaveLength(columns);
      expect(rows[0]!.startsWith("Tea ..")).toBe(true);
      expect(rows[0]!.endsWith(" 2.40")).toBe(true);
    }
  });

  it("uses the skin's leader", () => {
    const rows = rowsOf(pageOf(field, { label: "Tea", value: "2.40" }, 384, halloweenSkinData));
    expect(rows[0]).toBe(`Tea ${"*".repeat(32 - 3 - 4 - 2)} 2.40`);
  });

  it("is two Rows at 384 dots and one Row at 576 dots when the label and value fit only on wide paper", () => {
    const options = { label: "Gift wrapped by the shop team", value: "£1,240.00" };
    expect(Array.from(options.label).length + Array.from(options.value).length + 4).toBeGreaterThan(32);
    expect(Array.from(options.label).length + Array.from(options.value).length + 4).toBeLessThanOrEqual(48);
    const narrow = rowsOf(pageOf(field, options, 384));
    expect(narrow).toHaveLength(2);
    expect(narrow[0]!.trimEnd()).toBe(options.label);
    expect(narrow[1]).toHaveLength(32);
    expect(narrow[1]!.endsWith(options.value)).toBe(true);
    expect(rowsOf(pageOf(field, options, 576))).toHaveLength(1);
  });

  it("wraps a 60 character label and keeps the value on its own Row", () => {
    const label = "A very long label that goes on and on and on and on and on.";
    expect(Array.from(label)).toHaveLength(59);
    const rows = rowsOf(pageOf(field, { label, value: "12" }, 384));
    expect(rows.length).toBeGreaterThanOrEqual(3);
    expect(rows[rows.length - 1]!.trimEnd().endsWith("12")).toBe(true);
  });
});
