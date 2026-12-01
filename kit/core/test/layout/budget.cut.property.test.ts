import fc from "fast-check";
import { expect, test } from "vitest";
import type { ReceiptDocument } from "../../src/types.js";
import { budgeted, cutDocumentArbitrary, stepsOf, wide } from "./budget.helpers.js";

// Feature: receipt-layout, Property 37: Every cut gets one feed Row and is never removed

type Node = { name: string; children?: Node[] };

const countCuts = (parts: Node[]): number => parts.reduce((sum, p) => sum + (p.name === "cut" ? 1 : countCuts(p.children ?? [])), 0);
const holdsCut = (part: Node): boolean => part.name === "cut" || (part.children ?? []).some(holdsCut);

/** The Part at a Path such as ["parts", 2, "children", 0], read from the input document. */
function at(document: ReceiptDocument, path: readonly (string | number)[]): Node {
  let node: unknown = document;
  for (const key of path) node = (node as Record<string | number, unknown>)[key];
  return node as Node;
}

test("Property 37: every cut keeps its feed Row and never appears in a note", () => {
  fc.assert(
    fc.property(cutDocumentArbitrary, fc.double({ min: 0, max: 1.2, noNaN: true }), (document, fraction) => {
      const { page } = budgeted(document, fraction);
      const cuts = countCuts(document.parts as unknown as Node[]);
      const feedHeight = Math.round(wide.cutterMm * wide.dotsPerMm);
      const items = page.placedItems.filter((item) => item.kind === "cut");
      expect(items).toHaveLength(cuts);
      for (const item of items) expect(item).toMatchObject({ x: 0, width: 576, height: feedHeight });
      for (const step of stepsOf(page.layoutReport)) expect(holdsCut(at(document, step.path))).toBe(false);
    }),
    { numRuns: 300 },
  );
});
