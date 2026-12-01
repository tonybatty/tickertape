import fc from "fast-check";
import { expect, test } from "vitest";
import { checkParts } from "../../src/layout/check-parts.js";
import { PART_LAYOUTERS } from "../../src/layout/parts.js";
import { standardRegistry } from "../../src/parts/index.js";
import type { ReceiptDocument } from "../../src/types.js";
import { documentArbitrary } from "./arbitraries.js";

// Feature: receipt-layout, Property 35: A Part name with no layouter fails by Path

type Node = Record<string, unknown>;

/** Every Part in the document, with its Path, at any depth. */
function collect(parts: unknown, path: (string | number)[], out: { path: (string | number)[]; part: Node }[]): void {
  if (!Array.isArray(parts)) return;
  parts.forEach((part: Node, i) => {
    const here = [...path, i];
    out.push({ path: here, part });
    for (const key of ["children", "items", "variants"]) collect(part[key], [...here, key], out);
  });
}

test("the dispatch map has exactly the names of the standard registry", () => {
  expect(Object.keys(PART_LAYOUTERS).sort()).toEqual([...standardRegistry.names].sort());
});

test("Property 35: A Part name with no layouter fails by Path", () => {
  fc.assert(
    fc.property(documentArbitrary, fc.nat(), fc.constantFrom("bogus", "Group", "", "constructor"), (generated, pick, name) => {
      const document = structuredClone(generated) as unknown as ReceiptDocument;
      const all: { path: (string | number)[]; part: Node }[] = [];
      collect(document.parts, ["parts"], all);
      fc.pre(all.length > 0);
      const target = all[pick % all.length]!;
      target.part["name"] = name;

      const result = checkParts(document);
      expect(result.ok).toBe(false);
      if (result.ok) return;
      // The first unknown name in document order is the renamed Part itself,
      // because a renamed Part is checked before anything inside it.
      const where = target.path.join(".");
      expect(result.field).toBe(where);
      expect(result.message).toContain(where);
      expect(result.message).toContain(`"${name}"`);
    }),
    { numRuns: 200 },
  );
});

test("a document whose Parts all have layouters passes", () => {
  fc.assert(
    fc.property(documentArbitrary, (generated) => {
      expect(checkParts(generated as unknown as ReceiptDocument)).toEqual({ ok: true });
    }),
    { numRuns: 100 },
  );
});
