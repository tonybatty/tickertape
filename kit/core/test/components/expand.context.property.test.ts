import fc from "fast-check";
import { expect, test } from "vitest";
import { expand, type CustomPartDefinition } from "../../src/expand.js";
import { standardRegistry } from "../../src/parts/index.js";
import { CURRENT_VERSION } from "../../src/version.js";

const line = (value: string) => ({ name: "textLine", text: [{ text: value, bold: false }] });
const doc = (parts: unknown[]) => ({ version: CURRENT_VERSION, parts });

const contextArbitrary = fc.oneof(
  fc.constant(undefined),
  fc.record({
    contentWidth: fc.integer({ min: 12, max: 576 }),
    cellWidth: fc.integer({ min: 1, max: 24 }),
    columns: fc.integer({ min: 1, max: 64 }),
  }),
  fc.string(),
  fc.integer(),
);

// Feature: component-library, Property 16: A context passes through unchanged
test("Property 16: a definition receives exactly the context given to expand", () => {
  fc.assert(
    fc.property(contextArbitrary, (context) => {
      const seen: unknown[][] = [];
      const probe: CustomPartDefinition = {
        name: "probe",
        expand: (...args: unknown[]) => {
          seen.push(args);
          return line("x");
        },
      };
      const result = expand(doc([{ name: "probe" }]), [probe], standardRegistry, undefined, context);
      expect(result.ok).toBe(true);
      expect(seen).toHaveLength(1);
      expect(seen[0]![1]).toBe(context);
    }),
    { numRuns: 100 },
  );
});

test("Property 16: documents with no custom parts give equal results with and without a context", () => {
  fc.assert(
    fc.property(fc.array(fc.string({ maxLength: 20 }), { maxLength: 5 }), contextArbitrary, (texts, context) => {
      const document = doc(texts.map(line));
      const without = expand(document, [], standardRegistry);
      const withContext = expand(document, [], standardRegistry, undefined, context);
      expect(withContext).toEqual(without);
    }),
    { numRuns: 100 },
  );
});
