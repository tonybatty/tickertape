// Feature: morning-paper, Property 18: The budget cuts in Tony's order and keeps what must stay (first half)
import { CURRENT_VERSION, PROFILE_58MM, type ReceiptDocument } from "@tickertape/core";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { realKit } from "../../src/kit.js";
import { applyDecisions, decisionsFrom } from "../../src/receipt/budget.js";
import { CUT_ORDER, PRIORITY, SECTION_ORDER } from "../../src/receipt/sections.js";
import type { SectionId } from "../../src/receipt/types.js";

const lineOf = (t: string) => ({ name: "textLine", text: [{ text: t, bold: false }] });

const docArb = fc
  .subarray([...SECTION_ORDER], { minLength: 1 })
  .chain((ids) => fc.tuple(fc.constant(ids as SectionId[]), fc.array(fc.integer({ min: 1, max: 12 }), { minLength: ids.length, maxLength: ids.length })));

function makeDoc(ids: SectionId[], lines: number[]): ReceiptDocument {
  return {
    version: CURRENT_VERSION,
    parts: ids.map((id, i) => ({
      name: "group",
      priority: PRIORITY[id],
      children: Array.from({ length: lines[i]! }, (_, k) => lineOf(`${id} line ${k}`)),
      ...(id === "sudoku" ? { variants: [{ name: "group", children: [lineOf("sudoku short")] }] } : {}),
    })),
  } as unknown as ReceiptDocument;
}

describe("Property 18: The budget cuts in Tony's order and keeps what must stay", () => {
  it("keeps only Cut_Order decisions in order, applies them without changing the input, and fits when cuts are enough", () => {
    fc.assert(
      fc.property(docArb, fc.integer({ min: 10, max: 400 }), ([ids, lines], budgetMm) => {
        const doc = makeDoc(ids, lines);
        const before = JSON.stringify(doc);
        const laid = realKit.layout(doc, PROFILE_58MM.printer, { lengthBudgetMm: budgetMm });
        expect(laid.ok).toBe(true);
        if (!laid.ok) return;
        const { decisions, stoppedEarly } = decisionsFrom(laid.page.layoutReport, ids);
        const removedIds = decisions.filter((d) => d.kind === "removed").map((d) => ids[d.index]!);
        for (const id of removedIds) expect(CUT_ORDER).toContain(id);
        // Removed in the Cut_Order: a prefix of the Cut_Order Sections that exist.
        const present = CUT_ORDER.filter((id) => ids.includes(id));
        expect(removedIds).toEqual(present.slice(0, removedIds.length));
        const out = applyDecisions(doc, decisions);
        expect(JSON.stringify(doc)).toBe(before);
        expect(out.parts.length).toBe(doc.parts.length - removedIds.length);
        const variant = decisions.find((d) => d.kind === "variant");
        if (variant && !removedIds.includes("sudoku")) {
          expect(JSON.stringify(out)).toContain("sudoku short");
          expect(JSON.stringify(out)).not.toContain("sudoku line 0");
        }
        if (!stoppedEarly) {
          const again = realKit.layout(out, PROFILE_58MM.printer);
          if (again.ok && decisions.length > 0) expect(again.page.totalLengthMm).toBeLessThanOrEqual(budgetMm + 0.001);
        }
      }),
      { numRuns: 100 },
    );
  });
});
