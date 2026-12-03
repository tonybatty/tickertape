import { describe, expect, it } from "vitest";
import { tickList } from "../../src/components/tickList.js";
import { describeComponent } from "./describeComponent.js";
import { halloweenSkinData, pageOf, rowsOf } from "./helpers.js";

describeComponent(tickList);

describe("tickList examples (Requirement 12.2)", () => {
  it("hangs a wrapped item under the first line of its text, not under the Mark", () => {
    const text = "Ring the garage about the car, then ask them for a price before the weekend comes";
    expect(Array.from(text)).toHaveLength(81);
    const rows = rowsOf(pageOf(tickList, { items: [{ text: text.slice(0, 80) }, { text: "Short" }] }, 384));
    expect(rows.length).toBeGreaterThanOrEqual(4);
    expect(rows[0]![0]).toBe("\u2610");
    expect(rows[0]!.slice(1, 2)).toBe(" ");
    expect(rows[0]!.slice(2).startsWith("Ring")).toBe(true);
    // The second line starts in the text column, which is cell 2.
    expect(rows[1]!.slice(0, 2)).toBe("  ");
    expect(rows[1]![2]).not.toBe(" ");
    const last = rows[rows.length - 1]!;
    expect(last[0]).toBe("\u2610");
    expect(last.slice(2).trimEnd()).toBe("Short");
  });
});

// fix-halloween-tick: the Halloween skin's done mark printed as a cross.
describe("the Halloween tick", () => {
  it("marks a done item with a tick, not a cross", () => {
    const rows = rowsOf(pageOf(tickList, { items: [{ text: "Done", done: true }] }, 384, halloweenSkinData));
    expect(rows[0]![0]).toBe("\u2713");
    expect(halloweenSkinData.marks["tickList"]).toEqual({ todo: "\u2022", done: "\u2713" });
  });
});
