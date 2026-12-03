// Spec: .kiro/specs/p18-load-flake. Two inputs that fast-check drew for Property 18 and that made its old checks fail.
import { PROFILE_58MM } from "@tickertape/core";
import { describe, expect, it } from "vitest";
import { realKit } from "../../src/kit.js";
import { buildPaper } from "../../src/receipt/build.js";
import { cityById } from "../../src/receipt/cities.js";
import { CAPS_NONE } from "../fakes/fake-kit.js";
import { FAKE_STORIES } from "../fakes/stories.js";
import { baseInput, count, NOW_MS, squash } from "../support.js";

const build = (input: ReturnType<typeof baseInput>, budgetCm: number) => {
  const r = buildPaper({ ...input, budgetCm }, PROFILE_58MM, realKit, CAPS_NONE);
  if (!r.ok) throw new Error(r.message);
  return r;
};

describe("Property 18 regressions", () => {
  it("a paper whose rounded length is inside the budget but whose exact length is not (seed 381099029)", () => {
    const input = baseInput({
      date: "2023-12-19",
      place: cityById("moscow")!,
      haunt: true,
      todos: ["eCxY uD", "kwLH GT"],
      note: "qfi",
      weather: { data: { code: 3, highC: 33, lowC: -5, rainPercent: 12, windKmh: 83 }, fetchedAtMs: NOW_MS - 11400000 },
      news: { data: { headlines: ["Ftk exqhx bcublag sikihymqmo."], onThisDay: { year: 1688, text: "Idqgus lymggkxgov qtofkgko pjwsintbqw hxy." } }, fetchedAtMs: NOW_MS },
      stories: [FAKE_STORIES.find((s) => s.id === "old-mill")!],
      storiesAddress: "https://example.org/tickertape/stories/",
    });
    const unreduced = build(input, 10000);
    // The measured cause: the rounded length is inside the budget, the exact length is not.
    // The budget is taken from the measured length, so this holds whatever the layout makes of the paper.
    const exactMm = unreduced.page.totalLengthMm;
    const budgetCm = Math.round(exactMm / 10 * 100) / 100 - 0.01;
    expect(unreduced.lengthCm).toBeLessThanOrEqual(budgetCm);
    expect(exactMm).toBeGreaterThan(budgetCm * 10);
    // So the builder was right to leave On this day out.
    expect(build(input, budgetCm).fits.some((f) => f.part === "onThisDay" && f.reason === "Over the length budget.")).toBe(true);
  });

  it("a short removed text is found inside other words, so the count must be compared with a baseline (seed 1117461757)", () => {
    const input = baseInput({
      date: "2080-12-17",
      place: cityById("honolulu")!,
      todos: ["gqL Ia", "Q b"],
      note: "T .m",
      weather: { data: { code: 61, highC: 5, lowC: -20, rainPercent: 54, windKmh: 80 }, fetchedAtMs: NOW_MS - 11400000 },
      news: { data: { headlines: ["Aa."], onThisDay: { year: 1000, text: "Er." } }, fetchedAtMs: NOW_MS },
    });
    const r = build(input, 1);
    expect(r.fits.some((f) => f.part === "onThisDay" && f.reason === "Over the length budget.")).toBe(true);
    // The measured cause: the removed text is still in the paper, as part of "December.".
    expect(squash(r.text)).toContain(squash("Er."));
    const base = build({ ...input, news: { ...input.news!, data: { ...input.news!.data, onThisDay: null } } }, 10000);
    expect(count(squash(r.text), squash("Er."))).toBeLessThanOrEqual(count(squash(base.text), squash("Er.")));
  });
});
