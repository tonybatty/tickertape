import { describe, expect, it } from "vitest";
import { stub } from "../../src/components/stub.js";
import { cells, centreIndent, group, line, mark, repeatTo, run } from "../../src/components/text.js";
import { expand } from "../../src/expand.js";
import { toCustomPart } from "../../src/components/define.js";
import { standardRegistry } from "../../src/parts/index.js";
import { CURRENT_VERSION } from "../../src/version.js";
import { accepted, contextAt, pageOf } from "./helpers.js";
import { TEST_WIDTHS } from "./describeComponent.js";

const titleItems = (page: ReturnType<typeof pageOf>) => page.placedItems.filter((item) => item.kind === "text" && item.scale === 2);
const rowYs = (page: ReturnType<typeof pageOf>) => [...new Set(page.placedItems.map((item) => item.y))];

describe("big stub (Requirements 6.1 to 6.7)", () => {
  it("sets Phone the dentist at 384 dots as two lines of 48 dots", () => {
    const items = titleItems(pageOf(stub, { title: "Phone the dentist", big: true }, 384));
    expect(items.map((item) => item.text?.toLowerCase())).toEqual(["phone the", "dentist"]);
    for (const item of items) expect(item.height).toBe(48);
  });

  it("breaks a 60-character word into four lines", () => {
    const items = titleItems(pageOf(stub, { title: "x".repeat(60), big: true }, 384));
    expect(items.map((item) => item.text?.length)).toEqual([16, 16, 16, 12]);
  });

  it("has no perforation Row and no empty Row when big has no code and no note", () => {
    const page = pageOf(stub, { title: "Milk", big: true }, 384);
    expect(page.plainText.split("\n")).toHaveLength(1);
    expect(page.plainText.includes("- -")).toBe(false);
    expect(rowYs(page)).toHaveLength(1);
  });

  it("has no code line when code is absent and big is absent", () => {
    const page = pageOf(stub, { title: "Admit one" }, 384);
    expect(page.plainText.split("\n")).toHaveLength(3);
  });

  it("gives the same Parts as the component-library stub for a short title with a code", () => {
    const options = { title: "T".repeat(24), code: "A 0042", note: "Keep this part" };
    for (const width of TEST_WIDTHS) {
      const context = contextAt(width);
      const skin = accepted(stub);
      const s = 32;
      const outer = Math.floor((context.columns - s) / 2);
      const tear = line([run(repeatTo(mark(skin, "stub", "perforation"), s), "body", skin)], outer);
      const inside = (text: string, role: "title" | "heading" | "body") => line([run(text, role, skin)], outer + centreIndent(cells(text), s));
      const before = group(tear, inside(options.title, "heading"), inside(options.code, "title"), inside(options.note, "body"), tear);
      expect(stub.build(options, skin, context)).toEqual(before);
    }
  });

  it("centres a one-line big title to within one cell, and starts a longer one at the stub's left edge", () => {
    for (const width of TEST_WIDTHS) {
      const offset = width === 512 ? 32 : 0;
      const left = offset + Math.floor((Math.floor(width / 12) - 32) / 2) * 12;
      const one = titleItems(pageOf(stub, { title: "Milk", big: true }, width))[0]!;
      const centreGap = Math.abs(one.x - left - (384 - one.width) / 2);
      expect(centreGap).toBeLessThanOrEqual(12);
      const many = titleItems(pageOf(stub, { title: "Post Anna's parcel before the shop shuts at five", big: true }, width));
      expect(many.length).toBeGreaterThan(1);
      for (const item of many) expect(item.x).toBe(left);
    }
  });

  it("is at most STUB_DOTS wide at 576 dots", () => {
    const page = pageOf(stub, { title: "Post Anna's parcel before the shop shuts at five", big: true, code: "1", note: "n" }, 576);
    const leftmost = Math.min(...page.placedItems.map((item) => item.x));
    const rightmost = Math.max(...page.placedItems.map((item) => item.x + item.width));
    expect(rightmost - leftmost).toBeLessThanOrEqual(384);
  });

  it("names stub and title for a title of 61 characters", () => {
    const result = expand(
      { version: CURRENT_VERSION, parts: [{ name: "stub", title: "x".repeat(61) }] },
      [toCustomPart(stub, accepted(stub))],
      standardRegistry,
      undefined,
      contextAt(384),
    );
    expect(result.ok).toBe(false);
    if (!result.ok) {
      const message = result.errors.map((error) => error.message).join(" ");
      expect(message).toContain("stub");
      expect(message).toContain("title");
    }
  });
});
