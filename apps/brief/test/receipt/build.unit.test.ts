import { PROFILE_58MM, PROFILE_80MM } from "@tickertape/core";
import { describe, expect, it } from "vitest";
import { realKit } from "../../src/kit.js";
import { buildPaper } from "../../src/receipt/build.js";
import { detectCapabilities } from "../../src/receipt/capabilities.js";
import { CITIES } from "../../src/receipt/cities.js";
import type { PaperInput } from "../../src/receipt/types.js";

const input = (over: Partial<PaperInput> = {}): PaperInput => ({
  date: "2026-12-01",
  place: CITIES[0]!,
  haunt: false,
  todos: ["Phone the dentist", "Buy milk"],
  note: "",
  weather: null,
  news: null,
  stories: [],
  storiesAddress: null,
  budgetCm: 60,
  partialCut: false,
  nowMs: 0,
  ...over,
});

describe("buildPaper", () => {
  const caps = detectCapabilities(realKit, PROFILE_58MM);

  it("builds London on 2026-12-01 at both widths", () => {
    for (const profile of [PROFILE_58MM, PROFILE_80MM]) {
      const r = buildPaper(input(), profile, realKit, caps);
      expect(r.ok).toBe(true);
      if (r.ok) {
        expect(r.page.plainText).toContain("The Morning Paper");
        expect(r.page.plainText).toContain("Tuesday 1 December 2026");
        expect(r.page.plainText).toContain("London");
      }
    }
  });

  it("gives the same paper for the same input", () => {
    const a = buildPaper(input(), PROFILE_58MM, realKit, caps);
    const b = buildPaper(input(), PROFILE_58MM, realKit, caps);
    expect(a).toEqual(b);
  });

  it("keeps the protected sections under a tiny budget", () => {
    const r = buildPaper(input({ budgetCm: 1 }), PROFILE_58MM, realKit, caps);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.overBudget).toBeGreaterThan(0);
      expect(r.page.plainText).toContain("Buy milk");
    }
  });
});
