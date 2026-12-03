import { PROFILE_58MM, PROFILE_80MM } from "@tickertape/core";
import { describe, expect, it } from "vitest";
import { realKit } from "../../src/kit.js";
import { buildPaper } from "../../src/receipt/build.js";
import { detectCapabilities } from "../../src/receipt/capabilities.js";
import { CITIES } from "../../src/receipt/cities.js";
import { DEFAULT_BUDGET_CM } from "../../src/receipt/store.js";
import type { PaperInput } from "../../src/receipt/types.js";

// Feature: writeup-readme, Property 8: The README data paragraph is true (Requirement 8.4)
// The README says the paper still prints with no weather and no news. This builds that paper.

const input: PaperInput = {
  date: "2026-12-01",
  place: CITIES[0]!,
  haunt: false,
  todos: ["Phone the dentist", "Buy milk"],
  note: "",
  weather: null,
  news: null,
  stories: [],
  storiesAddress: null,
  budgetCm: DEFAULT_BUDGET_CM,
  partialCut: false,
  nowMs: 0,
};

describe("Property 8: the paper still prints with no weather and no news", () => {
  it("builds at both widths and leaves the two parts out", () => {
    for (const profile of [PROFILE_58MM, PROFILE_80MM]) {
      const result = buildPaper(input, profile, realKit, detectCapabilities(realKit, profile));
      expect(result.ok, profile.printer.paperWidth.toString()).toBe(true);
      if (!result.ok) continue;
      expect(result.text).toContain("London");
      expect(result.text).toContain("Tuesday 1 December 2026");
      for (const part of ["weather", "news"]) {
        expect(result.fits.find((fit) => fit.part === part), part).toEqual({ part, state: "left-out", reason: "No data for today." });
      }
    }
  });
});
