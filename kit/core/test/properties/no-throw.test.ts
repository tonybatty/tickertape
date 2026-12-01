import fc from "fast-check";
import { describe, expect, test } from "vitest";
import { standardRegistry } from "../../src/parts/index.js";
import { validate } from "../../src/validate/index.js";
import { DEFAULT_LIMITS } from "../../src/limits.js";
import { receiptDocumentArbitrary } from "../support/arbitraries.js";

// Feature: receipt-document, Property 3: Validator never throws
// Validates: Requirements 3.7, 3.8, 13.3

function expectResult(input: unknown): void {
  const result = validate(input, standardRegistry);
  expect(typeof result.ok).toBe("boolean");
  if (!result.ok) expect(result.errors.length).toBeGreaterThan(0);
}

function nested(depth: number): unknown {
  let part: Record<string, unknown> = { name: "textLine", text: [{ text: "x", bold: false }] };
  for (let i = 0; i < depth; i += 1) part = { name: "group", children: [part] };
  return { version: "1", parts: [part] };
}

describe("Property 3: Validator never throws", () => {
  test("generator documents", () => {
    fc.assert(fc.property(receiptDocumentArbitrary(standardRegistry), expectResult), { numRuns: 100 });
  });

  test("arbitrary values", () => {
    fc.assert(fc.property(fc.anything(), expectResult), { numRuns: 300 });
  });

  test("arbitrary objects shaped like documents", () => {
    fc.assert(
      fc.property(fc.record({ version: fc.anything(), parts: fc.anything() }), expectResult),
      { numRuns: 300 },
    );
  });

  test("circular references", () => {
    fc.assert(
      fc.property(fc.nat({ max: 3 }), (where) => {
        const part: Record<string, unknown> = { name: "group", children: [] };
        const doc: Record<string, unknown> = { version: "1", parts: [part] };
        if (where === 0) doc["self"] = doc;
        else if (where === 1) (part["children"] as unknown[]).push(part);
        else if (where === 2) doc["parts"] = [doc];
        else part["self"] = doc;
        expectResult(doc);
      }),
    );
  });

  test("throwing getters", () => {
    fc.assert(
      fc.property(fc.nat({ max: 3 }), (where) => {
        const boom = { get: () => { throw new Error("boom"); }, enumerable: true };
        const part: Record<string, unknown> = { name: "textLine", text: [{ text: "x", bold: false }] };
        const doc: Record<string, unknown> = { version: "1", parts: [part] };
        if (where === 0) Object.defineProperty(doc, "parts", boom);
        else if (where === 1) Object.defineProperty(part, "text", boom);
        else if (where === 2) Object.defineProperty(part, "name", boom);
        else Object.defineProperty(doc, "version", boom);
        expectResult(doc);
      }),
    );
  });

  test("nesting deeper than maxNestingDepth", () => {
    const limit = DEFAULT_LIMITS.maxNestingDepth;
    fc.assert(
      fc.property(fc.integer({ min: limit + 1, max: limit + 300 }), (depth) => {
        const result = validate(nested(depth), standardRegistry);
        expect(result.ok).toBe(false);
      }),
      { numRuns: 30 },
    );
  });
});
