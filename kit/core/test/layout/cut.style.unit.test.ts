import { describe, expect, it } from "vitest";
import { TEAR_ROW_DOTS } from "../../src/layout/cut.js";
import { layout } from "../../src/layout/layout.js";
import { standardRegistry } from "../../src/parts/index.js";
import { TEAR_LINE_ROWS } from "../../src/raster/escpos-encode.js";
import type { ReceiptDocument } from "../../src/types.js";
import { validate } from "../../src/validate/index.js";
import { CURRENT_VERSION } from "../../src/version.js";
import { normalized, pageOf, profileOf, rowsOf } from "./layout.helpers.js";

const doc = (...parts: unknown[]) => ({ version: CURRENT_VERSION, parts }) as unknown as ReceiptDocument;
const text = (value: string) => ({ name: "textLine", text: [{ text: value, bold: false }] });
const profile = profileOf(384);
const normal = normalized(profile);

describe("cut styles (Requirements 2.1 to 2.8)", () => {
  it("TEAR_ROW_DOTS equals TEAR_LINE_ROWS", () => {
    expect(TEAR_ROW_DOTS).toBe(TEAR_LINE_ROWS);
  });

  it("lays out a tear as one 8 dot Row that is not a Cut_Row", () => {
    const { rows } = rowsOf([{ name: "cut", style: "tear" }], normal);
    expect(rows).toEqual([
      { height: 8, isCut: false, items: [{ kind: "cut", cutStyle: "tear", x: 0, y: 0, width: 384, height: 8 }] },
    ]);
  });

  it("lays out a partial as one Cut_Row of cutterMm with cutStyle partial", () => {
    const { rows } = rowsOf([{ name: "cut", style: "partial" }], normal);
    expect(rows).toEqual([
      { height: 40, isCut: true, items: [{ kind: "cut", cutStyle: "partial", x: 0, y: 0, width: 384, height: 40 }] },
    ]);
  });

  it("lays out full and no style as the Row of before, with no cutStyle key", () => {
    const before = { height: 40, isCut: true, items: [{ kind: "cut", x: 0, y: 0, width: 384, height: 40 }] };
    expect(rowsOf([{ name: "cut" }], normal).rows).toEqual([before]);
    expect(rowsOf([{ name: "cut", style: "full" }], normal).rows).toEqual([before]);
  });

  it("never removes a Part holding a tear or partial cut for a length budget", () => {
    for (const style of ["tear", "partial"]) {
      const document = doc(
        ...Array.from({ length: 20 }, (_, i) => ({ ...text(`line ${i}`), priority: 1 })),
        { name: "group", priority: 1, children: [text("stub"), { name: "cut", style }] },
      );
      const page = pageOf(document, profileOf(384, { partialCut: true }), 10);
      const cuts = page.placedItems.filter((item) => item.kind === "cut");
      expect(cuts).toHaveLength(1);
      expect(cuts[0]!.cutStyle).toBe(style);
    }
  });

  it("refuses a partial cut with the full message when the profile does not allow it", () => {
    const document = doc(text("a"), text("b"), text("c"), { name: "group", children: [text("d"), { name: "cut", style: "partial" }] });
    expect(layout(document, profile)).toEqual({
      ok: false,
      field: "parts.3.children.1.style",
      message:
        'The cut at parts.3.children.1 asks for a partial cut, but this printer profile does not say it can make one. Use style "tear", or set partialCut to true for a printer that can.',
    });
  });

  it("validates the three styles and refuses another at the style path", () => {
    for (const style of ["full", "partial", "tear"]) {
      expect(validate(doc({ name: "cut", style }), standardRegistry).ok).toBe(true);
    }
    const result = validate(doc({ name: "cut", style: "half" }), standardRegistry);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.some((error) => error.path.includes("style"))).toBe(true);
  });

  it("still refuses priority, variants and indent on cut", () => {
    for (const extra of [{ priority: 1 }, { variants: [{ name: "cut" }] }, { indent: 1 }]) {
      expect(validate(doc({ name: "cut", ...extra }), standardRegistry).ok).toBe(false);
    }
  });
});
