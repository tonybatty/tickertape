import fc from "fast-check";
import type { LayoutNote, Page } from "../../src/layout/types.js";
import type { ReceiptDocument } from "../../src/types.js";
import { pageOf, profileOf } from "./layout.helpers.js";

export const run = (text: string) => [{ text, bold: false }];

const shortText = fc.stringMatching(/^[a-z]{1,12}$/);
const priority = fc.option(fc.integer({ min: 0, max: 100 }), { nil: undefined });

/** A text line that may carry a priority and up to two shorter Variants. */
export const reducibleLineArbitrary = fc
  .record({
    text: fc.array(shortText, { minLength: 1, maxLength: 30 }).map((words) => words.join(" ")),
    priority,
    variants: fc.array(fc.array(shortText, { minLength: 1, maxLength: 3 }).map((w) => w.join(" ")), { maxLength: 2 }),
  })
  .map(({ text, priority: p, variants }) => {
    const part: Record<string, unknown> = { name: "textLine", text: run(text) };
    if (p !== undefined) part["priority"] = p;
    if (variants.length > 0) part["variants"] = variants.map((v) => ({ name: "textLine", text: run(v) }));
    return part;
  });

export const blankArbitrary = priority.map((p) => (p === undefined ? { name: "blankLine" } : { name: "blankLine", priority: p }));

/** Flat documents of reducible Parts, with no cut. */
export const flatDocumentArbitrary: fc.Arbitrary<ReceiptDocument> = fc
  .array(fc.oneof(reducibleLineArbitrary, blankArbitrary), { minLength: 1, maxLength: 10 })
  .map((parts) => ({ version: 1, parts }) as unknown as ReceiptDocument);

const cut = fc.constant({ name: "cut" });

/** Documents with cuts at the top level and inside groups, mixed with reducible Parts. */
export const cutDocumentArbitrary: fc.Arbitrary<ReceiptDocument> = fc
  .array(
    fc.oneof(
      reducibleLineArbitrary,
      cut,
      fc
        .array(fc.oneof(reducibleLineArbitrary, cut), { minLength: 1, maxLength: 3 })
        .chain((children) => priority.map((p) => (p === undefined ? { name: "group", children } : { name: "group", children, priority: p }))),
    ),
    { minLength: 1, maxLength: 8 },
  )
  .map((parts) => ({ version: 1, parts }) as unknown as ReceiptDocument);

export const wide = profileOf(576);

export const lengthOf = (document: ReceiptDocument): number => pageOf(document, wide).totalLengthMm;

/** The Page of a document under a budget that is a fraction of its full length. */
export function budgeted(document: ReceiptDocument, fraction: number): { page: Page; budget: number; full: number } {
  const full = lengthOf(document);
  const budget = Math.max(0.5, full * fraction);
  return { page: pageOf(document, wide, budget), budget, full };
}

export const stepsOf = (notes: readonly LayoutNote[]) => notes.filter((n) => n.kind === "variant-used" || n.kind === "part-removed");
