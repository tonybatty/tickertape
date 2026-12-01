import fc from "fast-check";
import { expect, test } from "vitest";
import type { ReceiptDocument } from "../../src/types.js";
import { budgeted, flatDocumentArbitrary, lengthOf, stepsOf } from "./budget.helpers.js";
import { pageOf } from "./layout.helpers.js";
import { wide } from "./budget.helpers.js";

// Feature: receipt-layout, Property 29: Budget reduction is ordered, exhausts Variants before removal, and is minimal

type Part = { priority?: number; variants?: unknown[] };

test("Property 29: Budget reduction is ordered, exhausts Variants before removal, and is minimal", () => {
  fc.assert(
    fc.property(flatDocumentArbitrary, fc.double({ min: 0.05, max: 0.95, noNaN: true }), (document, fraction) => {
      const parts = document.parts as unknown as Part[];
      const { page, budget } = budgeted(document, fraction);
      const steps = stepsOf(page.layoutReport);
      const priorityOf = (index: number) => parts[index]!.priority ?? 50; // a Part with no priority counts as 50
      const indexOf = (note: { path: readonly (string | number)[] }) => note.path[1] as number;

      // Priorities never go down, and within one Priority every Variant is used before any removal.
      let lastPriority = -1;
      let removedAtPriority = false;
      let previous: { kind: string; index: number } | undefined;
      for (const step of steps) {
        const index = indexOf(step);
        const priority = priorityOf(index);
        expect(priority).toBeGreaterThanOrEqual(lastPriority);
        if (priority > lastPriority) removedAtPriority = false;
        if (step.kind === "part-removed") removedAtPriority = true;
        else expect(removedAtPriority).toBe(false);
        // Later Parts go first among Parts at the same Priority and step kind.
        if (previous && previous.kind === step.kind && priorityOf(previous.index) === priority) {
          expect(index).toBeLessThanOrEqual(previous.index);
        }
        lastPriority = priority;
        previous = { kind: step.kind, index };
      }

      // Minimal: leaving out the last step puts the document over the budget again.
      if (steps.length > 0 && !page.layoutReport.some((n) => n.kind === "budget-exceeded")) {
        const removed = new Set<number>();
        const used = new Map<number, number>();
        for (const step of steps.slice(0, -1)) {
          const index = indexOf(step);
          if (step.kind === "part-removed") removed.add(index);
          else used.set(index, (used.get(index) ?? 0) + 1);
        }
        const rebuilt = parts
          .map((part, index) => {
            const count = used.get(index) ?? 0;
            return removed.has(index) ? undefined : count > 0 ? { ...(part.variants![count - 1] as object) } : part;
          })
          .filter((part) => part !== undefined);
        const before = pageOf({ version: 1, parts: rebuilt } as unknown as ReceiptDocument, wide);
        expect(before.totalLengthMm).toBeGreaterThan(budget);
      }
    }),
    { numRuns: 300 },
  );
});

test("a Part with no priority is cut after a Part with priority 49 and before one with 51", () => {
  const line = (priority?: number) => ({ name: "textLine", text: [{ text: "x", bold: false }], ...(priority === undefined ? {} : { priority }) });
  const document = { version: 1, parts: [line(51), line(), line(49)] } as unknown as ReceiptDocument;
  const budget = lengthOf(document) - 3;
  const steps = stepsOf(pageOf(document, wide, budget).layoutReport);
  expect(steps.map((s) => s.path[1])).toEqual([2]);
});
