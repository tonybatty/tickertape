import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { validateProfile } from "../../src/layout/profile.js";
import type { PrinterProfile } from "../../src/layout/types.js";
import { printerProfileArbitrary } from "./arbitraries.js";

// Feature: receipt-layout, Property 5: Invalid printer profile fields are rejected by name

const badNumber = fc.constantFrom(0, -1, -100, Number.NaN, Number.POSITIVE_INFINITY);

type Mutation = { field: string; apply: (p: PrinterProfile) => PrinterProfile };

const mutationArbitrary: fc.Arbitrary<Mutation> = fc.oneof(
  fc
    .integer({ min: -1000, max: 2000 })
    .filter((n) => ![384, 512, 576].includes(n))
    .map((v) => ({ field: "paperWidth", apply: (p: PrinterProfile) => ({ ...p, paperWidth: v }) })),
  fc.constantFrom("dotsPerMm", "bandLimit").chain((field) =>
    badNumber.map((v) => ({ field, apply: (p: PrinterProfile) => ({ ...p, [field]: v }) })),
  ),
  badNumber.map((v) => ({ field: "printHeadWidth", apply: (p: PrinterProfile) => ({ ...p, printHeadWidth: v }) })),
  fc
    .oneof(
      fc.constantFrom(0, -1, -4),
      fc.double({ min: 0.1, max: 8, noNaN: true }).filter((n) => !Number.isInteger(n)),
    )
    .map((v) => ({ field: "qrModuleDots", apply: (p: PrinterProfile) => ({ ...p, qrModuleDots: v }) })),
  fc.double({ min: -1000, max: -0.001, noNaN: true }).map((v) => ({
    field: "cutterMm",
    apply: (p: PrinterProfile) => ({ ...p, cutterMm: v }),
  })),
  fc.integer({ min: 1, max: 300 }).map((short) => ({
    field: "printHeadWidth",
    apply: (p: PrinterProfile) => ({ ...p, printHeadWidth: Math.max(1, p.paperWidth - short) }),
  })),
  fc.boolean().chain((above) =>
    fc.integer({ min: 1, max: 200 }).map((n) => ({
      field: "contentWidth",
      apply: (p: PrinterProfile) => ({
        ...p,
        contentWidth: above ? p.paperWidth + n : Math.max(0, p.font.cellWidth - Math.min(n, p.font.cellWidth)),
      }),
    })),
  ),
);

describe("Property 5: Invalid printer profile fields are rejected by name", () => {
  it("rejects one out-of-range field and names it", () => {
    fc.assert(
      fc.property(printerProfileArbitrary, mutationArbitrary, (profile, mutation) => {
        // A valid base, so the mutated field is the only problem.
        expect(validateProfile(profile).ok).toBe(true);
        const result = validateProfile(mutation.apply(profile));
        expect(result.ok).toBe(false);
        if (!result.ok) expect(result.field).toBe(mutation.field);
      }),
      { numRuns: 200 },
    );
  });

  it("accepts valid profiles and fills the defaults", () => {
    fc.assert(
      fc.property(printerProfileArbitrary, (profile) => {
        const result = validateProfile(profile);
        expect(result.ok).toBe(true);
        if (result.ok) {
          expect(result.profile.contentWidth).toBe(profile.contentWidth ?? profile.paperWidth);
          expect(result.profile.qrModuleDots).toBe(profile.qrModuleDots ?? 4);
          expect(result.profile.placementOffset).toBe(Math.floor((profile.printHeadWidth - profile.paperWidth) / 2));
        }
      }),
      { numRuns: 100 },
    );
  });
});
