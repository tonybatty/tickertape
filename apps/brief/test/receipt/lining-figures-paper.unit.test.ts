// Spec fix-lining-figures-body, Property 4: the paper with digits in its serif text keeps its limits.
import { PROFILE_58MM, PROFILE_80MM, inkReport, render } from "@tickertape/core";
import { describe, expect, it } from "vitest";
import { realKit } from "../../src/kit.js";
import { buildPaper } from "../../src/receipt/build.js";
import { detectCapabilities } from "../../src/receipt/capabilities.js";
import type { Story } from "../../src/stories.js";
import { NOW_MS, baseInput } from "../support.js";

const story: Story = {
  id: "numbers",
  title: "Room 11",
  author: "A. Writer",
  translator: null,
  shelf: 1,
  mark: "neither",
  markReason: "Neither.",
  text: "In 1945 the clock struck 1 and then 11.\n\nPage 1 of 1901 had 10 lines, 23 words and 4567 marks.",
  status: "reviewed",
  editionYear: 1890,
};

describe("lining figures in the paper", () => {
  for (const haunt of [false, true]) {
    for (const [name, profile] of [["80 mm", PROFILE_80MM], ["58 mm", PROFILE_58MM]] as const) {
      it(`Property 4: a news line with a year and a story with digits stay under 35 cm and the ink limit (${haunt ? "Daily Haunt" : "Morning Paper"}, ${name})`, () => {
        const news = {
          headlines: ["In 1945 the war ends in 11 days.", "A second headline.", "A third headline."],
          onThisDay: { year: 1945, text: "The 1 flag rises." },
        };
        const paper = buildPaper(
          baseInput({ haunt, budgetCm: 35, news: { data: news, fetchedAtMs: NOW_MS }, stories: [story], storiesAddress: "https://tonybatty.github.io/tickertape/stories/" }),
          profile,
          realKit,
          detectCapabilities(realKit, profile),
        );
        expect(paper.ok).toBe(true);
        if (!paper.ok) return;
        expect(paper.lengthCm).toBeLessThanOrEqual(35);
        expect(paper.overBudget).toBeNull();
        const drawn = render(paper.page, profile.printer);
        expect(drawn.ok).toBe(true);
        if (!drawn.ok) return;
        expect(inkReport(drawn.bitmap).withinLimit).toBe(true);
      });
    }
  }
});
