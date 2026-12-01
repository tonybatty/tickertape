import fc from "fast-check";
import { expect, test } from "vitest";
import { standardRegistry } from "../../src/parts/index.js";
import { validate } from "../../src/validate/index.js";
import { receiptDocumentArbitrary } from "../support/arbitraries.js";
import { changePart, getAt, partPaths, wrongTypeFor, type Json } from "../support/mutations.js";

// Feature: receipt-document, Property 4: Every error has a resolvable path and a message
// Validates: Requirements 3.9, 13.4

/** The path resolves in `input`, or its parent does and only the last key is missing. */
function resolvable(input: unknown, path: readonly (string | number)[]): boolean {
  if (path.length === 0) return true;
  const parent = getAt(input, path.slice(0, -1));
  return typeof parent === "object" && parent !== null;
}

function check(input: unknown): void {
  const result = validate(input, standardRegistry);
  if (result.ok) return;
  expect(result.errors.length).toBeGreaterThan(0);
  for (const error of result.errors) {
    expect(error.message.length).toBeGreaterThan(0);
    expect(resolvable(input, error.path)).toBe(true);
  }
}

test("Property 4: Every error has a resolvable path and a message (arbitrary values)", () => {
  fc.assert(fc.property(fc.anything(), check), { numRuns: 300 });
  fc.assert(
    fc.property(fc.record({ version: fc.anything(), parts: fc.anything() }), check),
    { numRuns: 300 },
  );
});

test("Property 4: Every error has a resolvable path and a message (mutated documents)", () => {
  fc.assert(
    fc.property(
      receiptDocumentArbitrary(standardRegistry),
      fc.nat(),
      fc.constantFrom("rename", "extra", "wrongType"),
      (d, pick, kind) => {
        const paths = partPaths(d);
        fc.pre(paths.length > 0);
        const path = paths[pick % paths.length] as (string | number)[];
        const mutated = changePart(d, path, (part: Json) => {
          if (kind === "rename") part["name"] = "noSuchPart";
          else if (kind === "extra") part["noSuchOption"] = 1;
          else {
            const keys = Object.keys(part).filter((k) => k !== "name");
            const key = keys[pick % Math.max(keys.length, 1)];
            if (key === undefined) part["noSuchOption"] = 1;
            else part[key] = wrongTypeFor(part[key]);
          }
        });
        check(mutated);
        expect(validate(mutated, standardRegistry).ok).toBe(false);
      },
    ),
    { numRuns: 200 },
  );
});
