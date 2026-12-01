import fc from "fast-check";
import { expect, test } from "vitest";
import { standardRegistry } from "../../src/parts/index.js";
import { validate } from "../../src/validate/index.js";
import {
  PAPER_WIDTHS,
  barRunArbitrary,
  documentArbitrary,
  layoutOptionsArbitrary,
  listArbitrary,
  plainStyledTextArbitrary,
  printerProfileArbitrary,
  styledTextArbitrary,
  targetedDocumentArbitrary,
} from "./arbitraries.js";

// These tests check the generators that the layout property tests build on, so
// a broken generator fails here rather than hiding a gap in a property.

const RUNS = { numRuns: 100 };

test("printerProfileArbitrary only builds profiles that satisfy Requirement 1", () => {
  fc.assert(
    fc.property(printerProfileArbitrary, (p) => {
      expect(PAPER_WIDTHS).toContain(p.paperWidth);
      expect(p.printHeadWidth).toBeGreaterThanOrEqual(p.paperWidth);
      expect(p.dotsPerMm).toBeGreaterThan(0);
      expect(p.bandLimit).toBeGreaterThan(0);
      expect(p.cutterMm).toBeGreaterThanOrEqual(0);
      if (p.contentWidth !== undefined) {
        expect(p.contentWidth).toBeGreaterThanOrEqual(p.font.cellWidth);
        expect(p.contentWidth).toBeLessThanOrEqual(p.paperWidth);
        expect(Number.isInteger(p.contentWidth)).toBe(true);
      }
      if (p.qrModuleDots !== undefined) expect(Number.isInteger(p.qrModuleDots)).toBe(true);
    }),
    RUNS,
  );
});

test("layoutOptionsArbitrary builds only positive budgets", () => {
  fc.assert(
    fc.property(layoutOptionsArbitrary, (o) => {
      if (o.lengthBudgetMm !== undefined) expect(o.lengthBudgetMm).toBeGreaterThan(0);
    }),
    RUNS,
  );
});

test("styledTextArbitrary reaches invisible and line break characters", () => {
  const samples = fc.sample(styledTextArbitrary, 300).flatMap((runs) => runs.map((r) => r.text)).join("");
  expect(samples).toMatch(/[\u00AD\u200B\u200C\u200D\u2060\uFEFF]/u);
  expect(samples).toMatch(/[\n\r\u0085\u2028\u2029]/u);
});

test("plainStyledTextArbitrary holds only printable ASCII", () => {
  fc.assert(
    fc.property(plainStyledTextArbitrary, (runs) => {
      for (const run of runs) expect(run.text).toMatch(/^[\x20-\x7e]+$/);
    }),
    RUNS,
  );
});

test("barRunArbitrary gives bars that share one indent", () => {
  fc.assert(
    fc.property(barRunArbitrary, (bars) => {
      expect(bars.length).toBeGreaterThan(0);
      expect(new Set(bars.map((b) => (b as { indent?: number }).indent)).size).toBe(1);
    }),
    RUNS,
  );
});

test("listArbitrary reaches the 120 item range", () => {
  const sizes = fc.sample(listArbitrary, 200).map((l) => (l.items as unknown[]).length);
  expect(Math.min(...sizes)).toBeGreaterThanOrEqual(1);
  expect(Math.max(...sizes)).toBeGreaterThan(60);
});

test("targeted documents pass the receipt-document Validator", () => {
  fc.assert(
    fc.property(targetedDocumentArbitrary, (d) => {
      const result = validate(d, standardRegistry);
      expect(result.ok).toBe(true);
    }),
    RUNS,
  );
});

test("documentArbitrary reuses the receipt-document generator", () => {
  fc.assert(
    fc.property(documentArbitrary, (d) => {
      expect(validate(d, standardRegistry).ok).toBe(true);
    }),
    RUNS,
  );
});
