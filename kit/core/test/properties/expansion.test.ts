import fc from "fast-check";
import { expect, test } from "vitest";
import { expand, type CustomPartDefinition } from "../../src/expand.js";
import { DEFAULT_LIMITS } from "../../src/limits.js";
import { standardRegistry } from "../../src/parts/index.js";
import { validate } from "../../src/validate/index.js";
import { receiptDocumentArbitrary, type PartInstance } from "../support/arbitraries.js";
import { CURRENT_VERSION } from "../../src/version.js";

// Feature: receipt-document, Property 8: Expansion of well-behaved Custom Parts is always accepted
// Validates: Requirements 8.2, 8.3, 13.8

// Each definition returns standard Parts that came from a valid generated document.
const definitions: CustomPartDefinition[] = [
  { name: "wrap", expand: (o) => [o["part"]] },
  { name: "twice", expand: (o) => [o["part"], o["part"]] },
  { name: "nest", expand: (o) => [{ name: "wrap", part: o["part"] }] },
];

const wrapped = (part: PartInstance, kind: number): PartInstance =>
  kind === 0 ? part : { name: definitions[kind - 1]!.name, part };

const expectedOf = (part: PartInstance, kind: number): PartInstance[] =>
  kind === 2 ? [part, part] : [part];

test("Property 8: Expansion of well-behaved Custom Parts is always accepted", () => {
  fc.assert(
    fc.property(
      receiptDocumentArbitrary(standardRegistry),
      fc.array(fc.integer({ min: 0, max: 3 }), { minLength: 6, maxLength: 6 }),
      (generated, kinds) => {
        const parts = generated.parts.map((p, i) => wrapped(p, kinds[i] ?? 0));
        const result = expand({ version: CURRENT_VERSION, parts }, definitions, standardRegistry);
        // The doubled Parts can push the count or a blank-line run over a Limit.
        // Skip those, since the property covers expansion within the Limits.
        const expected = generated.parts.flatMap((p, i) => expectedOf(p, kinds[i] ?? 0));
        const within = validate({ version: CURRENT_VERSION, parts: expected }, standardRegistry).ok;
        fc.pre(within);
        expect(result.ok).toBe(true);
        if (result.ok) {
          expect(result.document.parts).toEqual(expected);
          expect(validate(result.document, standardRegistry).ok).toBe(true);
        }
      },
    ),
    { numRuns: 200 },
  );
});

test("Property 8: Expansion of well-behaved Custom Parts is always accepted (inside containers)", () => {
  fc.assert(
    fc.property(
      receiptDocumentArbitrary(standardRegistry, { maxNestingDepth: 6 }),
      fc.integer({ min: 1, max: DEFAULT_LIMITS.maxExpansionDepth }),
      (generated, levels) => {
        fc.pre(generated.parts.length > 0);
        // A chain of `levels` Custom_Parts, each returning the next, ends in the Parts.
        const chain: CustomPartDefinition[] = Array.from({ length: levels }, (_, i) => ({
          name: `c${i}`,
          expand: () => (i === levels - 1 ? generated.parts : [{ name: `c${i + 1}` }]),
        }));
        const input = { version: CURRENT_VERSION, parts: [{ name: "group", children: [{ name: "c0" }] }] };
        const result = expand(input, chain, standardRegistry);
        fc.pre(validate({ version: CURRENT_VERSION, parts: [{ name: "group", children: generated.parts }] }, standardRegistry).ok);
        expect(result.ok).toBe(true);
        if (result.ok) {
          expect(result.document.parts).toEqual([{ name: "group", children: generated.parts }]);
        }
      },
    ),
    { numRuns: 100 },
  );
});
