import { PROFILE_58MM, PROFILE_80MM, inkReport, render } from "@tickertape/core";
import { describe, expect, it } from "vitest";
import { realKit } from "../../src/kit.js";
import { buildPaper } from "../../src/receipt/build.js";
import { dayNumber, fromDayNumber } from "../../src/receipt/date.js";
import { sayingFor } from "../../src/receipt/extras/picks.js";
import { SAYINGS } from "../../src/receipt/extras/sayings.js";
import { CUT_ORDER } from "../../src/receipt/sections.js";
import type { PaperInput } from "../../src/receipt/types.js";
import { CAPS_NONE } from "../fakes/fake-kit.js";
import { FAKE_STORIES } from "../fakes/stories.js";
import { baseInput, squash } from "../support.js";

const START = dayNumber("2026-12-01");
const input = (over: Partial<PaperInput>): PaperInput => ({ ...baseInput(), stories: FAKE_STORIES, budgetCm: 200, ...over });
const words = (text: string): string[] => text.toLowerCase().match(/[a-z]+/g) ?? [];

describe("paper-saying data and picks", () => {
  // Feature: paper-saying, Property 4: The records name their source
  it("has 30 sayings of one sentence with an almanac year, a page and a link", () => {
    expect(SAYINGS).toHaveLength(30);
    expect(new Set(SAYINGS.map((s) => s.id)).size).toBe(30);
    expect(new Set(SAYINGS.map((s) => s.text)).size).toBe(30);
    for (const s of SAYINGS) {
      expect(s.almanacYear, s.id).toBeGreaterThanOrEqual(1733);
      expect(s.almanacYear, s.id).toBeLessThanOrEqual(1758);
      expect(s.year, s.id).toBeLessThan(1931);
      expect(Number.isInteger(s.page) && s.page > 0, s.id).toBe(true);
      expect(s.link, s.id).toMatch(/^https:\/\/archive\.org\/details\/prefacesproverbs00fran\/page\/n\d+$/);
      expect(words(s.text).length, s.id).toBeLessThanOrEqual(25);
      expect(s.text, s.id).toMatch(/^[A-Z][^.;?!]*[;]?[^.?!]*\.$/);
      expect(s.text, s.id).not.toMatch(/\s[;:,.]|\S- \S|[|{}\\^~_]/);
    }
  });

  // Feature: paper-saying, Property 1: The pick is by date and reaches all 30
  it("is deterministic and reaches every saying in 30 days", () => {
    const seen = new Set(Array.from({ length: 30 }, (_, i) => sayingFor(fromDayNumber(START + i)).id));
    expect(seen.size).toBe(30);
    expect(sayingFor("2026-12-01")).toBe(sayingFor("2026-12-01"));
    expect(sayingFor(fromDayNumber(START + 30))).toBe(sayingFor("2026-12-01"));
    expect(sayingFor("1969-12-31")).toBe(SAYINGS[29]);
  });
});

describe("paper-saying section", () => {
  // Feature: paper-saying, Property 2: The saying and its year are printed
  it("prints the saying and 'Poor Richard, <year>' in the Morning Paper", () => {
    for (const date of ["2026-12-01", "2026-12-02", "2026-12-20"]) {
      const r = buildPaper(input({ date, haunt: false }), PROFILE_80MM, realKit, CAPS_NONE);
      expect(r.ok).toBe(true);
      if (!r.ok) continue;
      const s = sayingFor(date);
      const text = squash(r.text);
      expect(text, date).toContain(squash(s.text));
      expect(text, date).toContain(squash(`Poor Richard, ${s.almanacYear}`));
      expect(r.fits.find((f) => f.part === "saying")?.state).toBe("full");
    }
  });

  // Feature: paper-saying, Property 3: Not in the Daily Haunt
  it("leaves the saying out of the Daily Haunt", () => {
    const r = buildPaper(input({ haunt: true }), PROFILE_80MM, realKit, CAPS_NONE);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.fits.find((f) => f.part === "saying")).toEqual({ part: "saying", state: "left-out", reason: "Only in the Morning Paper." });
    expect(squash(r.text)).not.toContain(squash("Poor Richard,"));
  });

  // Feature: paper-saying, Property 5: The saying is cut first
  it("is the first section the budget removes", () => {
    // Spec paper-calm: On this day goes before the saying.
    expect(CUT_ORDER.slice(0, 4)).toEqual(["onThisDay", "saying", "tarot", "riddle"]);
    const full = buildPaper(input({ haunt: false }), PROFILE_58MM, realKit, CAPS_NONE);
    expect(full.ok).toBe(true);
    if (!full.ok) return;
    for (let cm = Math.floor(full.lengthCm); cm >= Math.floor(full.lengthCm) - 12; cm -= 1) {
      const r = buildPaper(input({ haunt: false, budgetCm: cm }), PROFILE_58MM, realKit, CAPS_NONE);
      expect(r.ok).toBe(true);
      if (!r.ok) continue;
      const removed = r.fits.filter((f) => f.reason === "Over the length budget.").map((f) => f.part);
      if (removed.includes("riddle")) expect(removed, `budget ${cm}`).toContain("saying");
      if (removed.some((p) => !["onThisDay", "saying", "tarot", "riddle"].includes(p))) expect(removed, `budget ${cm}`).toContain("riddle");
    }
  }, 120_000);

  // Feature: paper-saying, Property 6: Length and ink
  it("keeps the paper within 35 cm and the ink limit at both widths", () => {
    for (const profile of [PROFILE_80MM, PROFILE_58MM]) {
      for (const date of ["2026-12-01", "2026-12-08", "2026-12-25"]) {
        const r = buildPaper(input({ date, haunt: false, budgetCm: 35 }), profile, realKit, CAPS_NONE);
        expect(r.ok).toBe(true);
        if (!r.ok) continue;
        expect(r.lengthCm, date).toBeLessThanOrEqual(35);
        const drawn = render(r.page, profile.printer);
        expect(drawn.ok).toBe(true);
        if (drawn.ok) expect(inkReport(drawn.bitmap).withinLimit).toBe(true);
      }
    }
  }, 120_000);
});
