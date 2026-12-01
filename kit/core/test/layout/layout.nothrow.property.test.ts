import fc from "fast-check";
import { expect, test } from "vitest";
import { layout } from "../../src/layout/layout.js";
import type { PrinterProfile } from "../../src/layout/types.js";
import { layoutOptionsArbitrary, printerProfileArbitrary } from "./arbitraries.js";
import { anyDocumentArbitrary } from "./layout.helpers.js";

// Feature: receipt-layout, Property 1: Layout never throws, on valid or invalid input

test("Property 1: a valid document and profile give a Page", () => {
  fc.assert(
    fc.property(anyDocumentArbitrary, printerProfileArbitrary, layoutOptionsArbitrary, (document, profile, options) => {
      expect(layout(document, profile, options).ok).toBe(true);
    }),
    { numRuns: 200 },
  );
});

const breakers: readonly { field: string; apply: (p: PrinterProfile) => PrinterProfile }[] = [
  { field: "paperWidth", apply: (p) => ({ ...p, paperWidth: 100 }) },
  { field: "dotsPerMm", apply: (p) => ({ ...p, dotsPerMm: 0 }) },
  { field: "bandLimit", apply: (p) => ({ ...p, bandLimit: -1 }) },
  { field: "cutterMm", apply: (p) => ({ ...p, cutterMm: -3 }) },
  { field: "printHeadWidth", apply: (p) => ({ ...p, printHeadWidth: p.paperWidth - 1 }) },
  { field: "contentWidth", apply: (p) => ({ ...p, contentWidth: p.paperWidth + 1 }) },
  { field: "qrModuleDots", apply: (p) => ({ ...p, qrModuleDots: 0 }) },
];

test("Property 1: a profile that breaks one rule gives a failure that names the field", () => {
  fc.assert(
    fc.property(anyDocumentArbitrary, printerProfileArbitrary, fc.constantFrom(...breakers), (document, profile, breaker) => {
      const result = layout(document, breaker.apply(profile));
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.field).toBe(breaker.field);
    }),
    { numRuns: 200 },
  );
});
