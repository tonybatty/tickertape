import fc from "fast-check";
import { expect, test } from "vitest";
import { standardRegistry } from "../../src/parts/index.js";
import { editDistance } from "../../src/validate/suggest.js";
import { validate } from "../../src/validate/index.js";
import { receiptDocumentArbitrary } from "../support/arbitraries.js";
import { changePart, letterArbitrary, oneCharEdits, partPaths, type Path } from "../support/mutations.js";

// Feature: receipt-document, Property 10: Near-miss Part names get a close suggestion
// Validates: Requirements 3.6, 13.10

test("a one-character misspelling of a Part name suggests a registered name within distance 1", () => {
  fc.assert(
    fc.property(
      receiptDocumentArbitrary(standardRegistry),
      fc.nat(),
      fc.nat(),
      letterArbitrary,
      (d, pick, editPick, letter) => {
        const paths = partPaths(d);
        fc.pre(paths.length > 0);
        const path = paths[pick % paths.length] as Path;
        let mutatedName = "";
        const mutated = changePart(d, path, (part) => {
          const edits = oneCharEdits(String(part["name"]), letter).filter(
            (e) => !standardRegistry.names.includes(e),
          );
          mutatedName = edits[editPick % Math.max(edits.length, 1)] ?? "";
          part["name"] = mutatedName;
        });
        fc.pre(mutatedName !== "");
        const result = validate(mutated, standardRegistry);
        expect(result.ok).toBe(false);
        if (result.ok) return;
        const error = result.errors.find(
          (e) => e.path.length >= path.length && path.every((k, i) => e.path[i] === k) && e.suggestion !== undefined,
        );
        expect(error).toBeDefined();
        const suggestion = error?.suggestion as string;
        expect(standardRegistry.names).toContain(suggestion);
        expect(editDistance(mutatedName, suggestion)).toBeLessThanOrEqual(1);
      },
    ),
    { numRuns: 300 },
  );
});
