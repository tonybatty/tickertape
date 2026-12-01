import Ajv2020 from "ajv/dist/2020";
import fc from "fast-check";
import { expect, test } from "vitest";
import { generateJsonSchema } from "../../src/json-schema.js";
import { standardRegistry } from "../../src/parts/index.js";
import { receiptDocumentArbitrary } from "../support/arbitraries.js";

// Feature: receipt-document, Property 9: The generated JSON Schema accepts every valid document
// Validates: Requirements 12.1, 13.9

test("Property 9: The generated JSON Schema accepts every valid document", () => {
  const ajv = new Ajv2020({ strict: false, allErrors: false });
  const validateSchema = ajv.compile(generateJsonSchema(standardRegistry));
  fc.assert(
    fc.property(receiptDocumentArbitrary(standardRegistry), (d) => {
      const ok = validateSchema(JSON.parse(JSON.stringify(d)));
      expect(ok, JSON.stringify(validateSchema.errors)).toBe(true);
    }),
    { numRuns: 200 },
  );
});
