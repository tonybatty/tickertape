// Feature: morning-paper, Property 13: A headline is at most two lines and stays honest
import { CURRENT_VERSION, PROFILE_80MM, layout, type ReceiptDocument } from "@tickertape/core";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { plainText, shortenHeadline } from "../../src/receipt/news.js";

const htmlArb = fc.array(
  fc.oneof(
    fc.stringMatching(/^[A-Za-z ,.']{1,12}$/),
    fc.constantFrom("<b>", "</b>", '<a href="./x" title="y">', "</a>", "<!--Dec 01-->", "&amp;", "&lt;", "&gt;", "&quot;", "&#39;", "&nbsp;", "&#233;", "&#x2013;", "  \n\t "),
  ),
  { maxLength: 30 },
);

const wordsArb = fc.array(fc.stringMatching(/^[A-Za-z]{1,14}$/), { minLength: 1, maxLength: 40 }).map((w) => w.join(" "));

/** How many lines the kit's layout gives this text at `columns`, on a page whose content is exactly that wide. */
function linesAt(text: string, columns: number): number {
  const cell = PROFILE_80MM.printer.font.cellWidth;
  const printer = { ...PROFILE_80MM.printer, contentWidth: columns * cell };
  const doc = { version: CURRENT_VERSION, parts: [{ name: "textLine", text: [{ text, bold: false }] }] } as unknown as ReceiptDocument;
  const laid = layout(doc, printer);
  if (!laid.ok) throw new Error(laid.message);
  return laid.page.placedItems.filter((i) => i.kind === "text").length;
}

describe("Property 13: A headline is at most two lines and stays honest", () => {
  it("plainText leaves no tags, no listed entity and no runs of space", () => {
    fc.assert(
      fc.property(htmlArb, (parts) => {
        const out = plainText(parts.join(""));
        expect(out).not.toMatch(/[<>]/);
        expect(out).not.toMatch(/&(amp|lt|gt|quot|#39|nbsp);/);
        expect(out).not.toMatch(/\s\s/);
        expect(out).toBe(out.trim());
      }),
      { numRuns: 100 },
    );
  });

  it("shortenHeadline keeps a short headline and cuts a long one at a word", () => {
    fc.assert(
      fc.property(wordsArb, fc.integer({ min: 20, max: 48 }), (text, columns) => {
        const out = shortenHeadline(text, columns);
        expect(out.length).toBeGreaterThan(0);
        if (out === text) {
          expect(linesAt(text, columns)).toBeLessThanOrEqual(2);
          return;
        }
        expect(out.endsWith("…")).toBe(true);
        const kept = out.slice(0, -1);
        expect(text.startsWith(kept)).toBe(true);
        expect(text[kept.length] === " " || kept.length === 0 || !/[A-Za-z]/.test(text[kept.length] ?? "")).toBe(true);
        expect(linesAt(out, columns)).toBeLessThanOrEqual(2);
      }),
      { numRuns: 100 },
    );
  });
});
