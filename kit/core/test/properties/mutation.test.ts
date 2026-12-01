import fc from "fast-check";
import { expect, test } from "vitest";
import { standardRegistry } from "../../src/parts/index.js";
import { validate } from "../../src/validate/index.js";
import { receiptDocumentArbitrary } from "../support/arbitraries.js";
import { changePart, partPaths, wrongTypeFor, type Json, type Path } from "../support/mutations.js";

// Feature: receipt-document, Property 7: Mutating a valid document to break one rule always fails validation
// Validates: Requirements 3.1, 3.2, 3.3, 10.5, 13.7

const documents = receiptDocumentArbitrary(standardRegistry);

function pickPath(d: unknown, pick: number): Path {
  const paths = partPaths(d);
  fc.pre(paths.length > 0);
  return paths[pick % paths.length] as Path;
}

test("Property 7: Mutating a valid document to break one rule always fails validation (unknown Part name)", () => {
  fc.assert(
    fc.property(documents, fc.nat(), (d, pick) => {
      const mutated = changePart(d, pickPath(d, pick), (part) => { part["name"] = "unregisteredPart"; });
      expect(validate(mutated, standardRegistry).ok).toBe(false);
    }),
    { numRuns: 200 },
  );
});

test("Property 7: Mutating a valid document to break one rule always fails validation (undeclared option)", () => {
  fc.assert(
    fc.property(documents, fc.nat(), (d, pick) => {
      const mutated = changePart(d, pickPath(d, pick), (part) => { part["undeclaredOption"] = true; });
      expect(validate(mutated, standardRegistry).ok).toBe(false);
    }),
    { numRuns: 200 },
  );
});

test("Property 7: Mutating a valid document to break one rule always fails validation (wrong-type value)", () => {
  fc.assert(
    fc.property(documents, fc.nat(), fc.nat(), (d, pick, optionPick) => {
      const path = pickPath(d, pick);
      const mutated = changePart(d, path, (part: Json) => {
        const keys = Object.keys(part).filter((k) => k !== "name");
        fc.pre(keys.length > 0);
        const key = keys[optionPick % keys.length] as string;
        part[key] = wrongTypeFor(part[key]);
      });
      expect(validate(mutated, standardRegistry).ok).toBe(false);
    }),
    { numRuns: 200 },
  );
});

test("Property 7: Mutating a valid document to break one rule always fails validation (out-of-range value)", () => {
  fc.assert(
    fc.property(documents, fc.nat(), (d, pick) => {
      const path = pickPath(d, pick);
      let touched = false;
      const mutated = changePart(d, path, (part: Json) => {
        for (const key of ["indent", "priority"]) {
          if (typeof part[key] === "number") {
            part[key] = -1_000_000_000;
            touched = true;
          }
        }
      });
      fc.pre(touched);
      expect(validate(mutated, standardRegistry).ok).toBe(false);
    }),
    { numRuns: 200 },
  );
});
