import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { SIZES, shotName } from "../scripts/shot-name.js";

// Feature: design-pass-stories, Property 1: Picture names follow the rule. Validates: Requirements 1.3

const round = fc.integer({ min: 1, max: 4 });
const size = fc.constantFrom("laptop", "phone") as fc.Arbitrary<"laptop" | "phone">;
const view = fc.constantFrom("first", "printed") as fc.Arbitrary<"first" | "printed">;
const stage = fc.constantFrom("before", "after") as fc.Arbitrary<"before" | "after">;

describe("design-pass-stories: shotName", () => {
  it("Property 1: names follow the rule", () => {
    fc.assert(
      fc.property(round, size, view, stage, (r, s, v, g) => {
        expect(shotName(r, s, v, g)).toMatch(/^round[1234]-(laptop|phone)-(first|printed)-(before|after)\.png$/);
        expect(shotName(r, s, v, g)).toBe(`round${r}-${s}-${v}-${g}.png`);
      }),
      { numRuns: 100 },
    );
  });

  it("Property 1: different inputs give different names", () => {
    fc.assert(
      fc.property(fc.tuple(round, size, view, stage), fc.tuple(round, size, view, stage), (a, b) => {
        const same = a.every((x, i) => x === b[i]);
        expect(shotName(...a) === shotName(...b)).toBe(same);
      }),
      { numRuns: 100 },
    );
  });

  it("the sizes are the two of the spec", () => {
    expect(SIZES).toEqual({ laptop: { width: 1366, height: 768 }, phone: { width: 390, height: 844 } });
  });
});
