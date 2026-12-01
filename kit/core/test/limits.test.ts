import { describe, expect, test } from "vitest";
import { DEFAULT_LIMITS, resolveLimits, type Limits } from "../src/limits.js";

describe("resolveLimits", () => {
  test("DEFAULT_LIMITS holds the design values", () => {
    expect(DEFAULT_LIMITS).toEqual({
      maxParts: 2000,
      maxConsecutiveBlankLines: 20,
      maxNestingDepth: 32,
      maxTextLength: 2000,
      maxImageDimension: 4096,
      maxImageBytes: 5_000_000,
      maxImageWidthMm: 200,
      maxIndent: 64,
      maxQrDataLength: 2953,
      maxTableColumns: 16,
      maxTableCells: 4000,
      maxExpansionDepth: 10,
      priorityRange: { min: 0, max: 100 },
    });
  });

  test("no Limits gives the defaults", () => {
    expect(resolveLimits()).toEqual({ ok: true, limits: DEFAULT_LIMITS });
    expect(resolveLimits({})).toEqual({ ok: true, limits: DEFAULT_LIMITS });
  });

  test("resolving does not hand out the shared default object", () => {
    const result = resolveLimits();
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.limits).not.toBe(DEFAULT_LIMITS);
      result.limits.priorityRange.max = 1;
    }
    expect(DEFAULT_LIMITS.priorityRange.max).toBe(100);
  });

  test("a partial object overrides only the fields it supplies", () => {
    const result = resolveLimits({ maxParts: 5, priorityRange: { min: 1, max: 9 } });
    expect(result).toEqual({
      ok: true,
      limits: { ...DEFAULT_LIMITS, maxParts: 5, priorityRange: { min: 1, max: 9 } },
    });
  });

  test("an undefined field keeps its default", () => {
    expect(resolveLimits({ maxParts: undefined } as unknown as Partial<Limits>)).toEqual({ ok: true, limits: DEFAULT_LIMITS });
  });

  const numericFields = Object.keys(DEFAULT_LIMITS).filter((k) => k !== "priorityRange");
  const bad: [string, unknown][] = [
    ["zero", 0],
    ["negative", -1],
    ["fractional", 1.5],
    ["NaN", Number.NaN],
    ["Infinity", Number.POSITIVE_INFINITY],
    ["a string", "5"],
    ["null", null],
  ];

  for (const field of numericFields) {
    for (const [label, value] of bad) {
      test(`${field} as ${label} fails and names the field`, () => {
        const result = resolveLimits({ [field]: value } as Partial<Limits>);
        expect(result.ok).toBe(false);
        if (!result.ok) {
          expect(result.errors).toHaveLength(1);
          expect(result.errors[0]!.path).toEqual(["limits", field]);
          expect(result.errors[0]!.message).toContain(field);
        }
      });
    }
  }

  test("every invalid field is listed", () => {
    const result = resolveLimits({ maxParts: 0, maxIndent: -3 });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.map((e) => e.path)).toEqual([
        ["limits", "maxParts"],
        ["limits", "maxIndent"],
      ]);
    }
  });

  test("an invalid priorityRange fails and names the field", () => {
    for (const range of [{ min: 5, max: 1 }, { min: -1, max: 3 }, { min: 0.5, max: 3 }, null, 4]) {
      const result = resolveLimits({ priorityRange: range } as unknown as Partial<Limits>);
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.errors[0]!.path).toEqual(["limits", "priorityRange"]);
    }
  });

  test("a throwing getter gives a failure instead of throwing", () => {
    const partial = {
      get maxParts(): number {
        throw new Error("boom");
      },
    } as Partial<Limits>;
    expect(resolveLimits(partial).ok).toBe(false);
  });
});
