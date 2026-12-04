import { PROFILE_58MM, PROFILE_80MM, inkReport, render } from "@tickertape/core";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { realKit } from "../../src/kit.js";
import { buildPaper } from "../../src/receipt/build.js";
import { addDays, dayNumber, fromDayNumber } from "../../src/receipt/date.js";
import { CARDS } from "../../src/receipt/extras/cards.js";
import { cardFor, isAbridged, riddleFor } from "../../src/receipt/extras/picks.js";
import { RIDDLES } from "../../src/receipt/extras/riddles.js";
import { CUT_ORDER } from "../../src/receipt/sections.js";
import type { PaperInput } from "../../src/receipt/types.js";
import { CAPS_NONE } from "../fakes/fake-kit.js";
import { baseInput, squash } from "../support.js";

const START = dayNumber("2026-12-01");
const dateArb = fc.integer({ min: 0, max: 3000 }).map((n) => fromDayNumber(START + n));
const words = (text: string): string => squash(text.replace(/\n/g, " "));
const input = (over: Partial<PaperInput>): PaperInput => ({ ...baseInput(), budgetCm: 200, ...over });

describe("paper-extras picks", () => {
  // Feature: paper-extras, Property 1: The picks are by date
  it("is deterministic, in range, and yesterday is the pick of the previous date", () => {
    fc.assert(
      fc.property(dateArb, (date) => {
        expect(riddleFor(date)).toBe(riddleFor(date));
        expect(RIDDLES).toContain(riddleFor(date));
        expect(CARDS).toContain(cardFor(date));
        expect(riddleFor(addDays(date, -1))).toBe(RIDDLES[(dayNumber(date) - 1 + 30 * 1000) % 30]);
      }),
      { numRuns: 200 },
    );
  });

  // Feature: paper-extras, Property 1: Every riddle and card is reachable
  it("reaches all 30 riddles in 30 days and all 22 cards in 22 days", () => {
    const riddles = new Set(Array.from({ length: 30 }, (_, i) => riddleFor(fromDayNumber(START + i)).id));
    const cards = new Set(Array.from({ length: 22 }, (_, i) => cardFor(fromDayNumber(START + i)).id));
    expect(riddles.size).toBe(30);
    expect(cards.size).toBe(22);
    expect(riddleFor("1969-12-31")).toBe(RIDDLES[29]);
  });
});

describe("paper-extras sections", () => {
  // Feature: paper-extras, Property 2: The riddle and yesterday's answer are copied
  it("prints today's riddle and its answer, and not yesterday's riddle, in both editions (spec paper-choices)", () => {
    for (const haunt of [false, true]) {
      for (const date of ["2026-12-01", "2026-12-02", "2026-12-17"]) {
        const r = buildPaper(input({ date, haunt }), PROFILE_80MM, realKit, CAPS_NONE);
        expect(r.ok).toBe(true);
        if (!r.ok) continue;
        const text = squash(r.text);
        const today = riddleFor(date);
        const yesterday = riddleFor(addDays(date, -1));
        expect(text, `${date} riddle`).toContain(words(today.text));
        expect(text, `${date} yesterday's riddle`).not.toContain(words(yesterday.text));
        expect(text, `${date} answer`).toContain(words(today.answer));
        // Spec answer-and-stub-words: above the to-dos (baseInput has to-dos), last when there are none.
        expect(text.indexOf(words(today.answer)), `${date} the answer is above the to-dos`).toBeLessThan(text.indexOf(words("Buy milk")));
        const bare = buildPaper(input({ date, haunt, todos: [] }), PROFILE_80MM, realKit, CAPS_NONE);
        expect(bare.ok && squash(bare.text).endsWith(words(today.answer)), `${date} the answer is last with no to-dos`).toBe(true);
        expect(r.fits.find((f) => f.part === "riddle")?.state).toBe("full");
      }
    }
  });

  // Feature: paper-extras, Property 3: The tarot is in the Daily Haunt only
  it("leaves the tarot out of the Morning Paper and prints it in the Daily Haunt", () => {
    const paper = buildPaper(input({ haunt: false }), PROFILE_80MM, realKit, CAPS_NONE);
    const haunt = buildPaper(input({ haunt: true }), PROFILE_80MM, realKit, CAPS_NONE);
    expect(paper.ok && haunt.ok).toBe(true);
    if (!paper.ok || !haunt.ok) return;
    expect(paper.fits.find((f) => f.part === "tarot")).toEqual({ part: "tarot", state: "left-out", reason: "Only in the Daily Haunt." });
    expect(haunt.fits.find((f) => f.part === "tarot")?.state).toBe("full");
    expect(squash(paper.text)).not.toContain(squash("For amusement only."));
  });

  // Feature: paper-extras, Property 4: The card is copied
  it("prints the card's name, shortened meaning and the amusement line", () => {
    for (const date of fc.sample(dateArb, 12)) {
      const r = buildPaper(input({ date, haunt: true }), PROFILE_58MM, realKit, CAPS_NONE);
      expect(r.ok).toBe(true);
      if (!r.ok) continue;
      const card = cardFor(date);
      const text = squash(r.text);
      expect(text, card.id).toContain(squash(card.name.toUpperCase()));
      expect(text, card.id).toContain(words(card.shortened));
      expect(text, card.id).toContain(squash("From A. E. Waite's Pictorial Key to the Tarot, 1910. For amusement only."));
      // "Abridged." is printed exactly when the meaning has fewer words than the full passage.
      expect(text.includes(squash("For amusement only. Abridged.")), card.id).toBe(isAbridged(card));
    }
  });

  // Feature: paper-extras, Property 4: The three readings Tony asked back are whole
  it("keeps the first readings of the Star, the Hermit and the Magician", () => {
    const by = (n: number): string => CARDS.find((c) => c.number === n)!.shortened;
    expect(by(17)).toBe("Loss, theft, privation, abandonment.");
    expect(by(9)).toContain("treason");
    expect(by(1)).toContain("sickness, pain, loss, disaster");
  });

  // Feature: paper-extras, Property 4: isAbridged compares word counts
  it("calls a meaning abridged when it has fewer words than the passage", () => {
    const card = CARDS[0]!;
    expect(isAbridged(card)).toBe(true);
    expect(isAbridged({ ...card, shortened: card.fullPassage })).toBe(false);
  });

  // Feature: paper-extras, Property 5: The paper stays within 35 cm and the ink limit
  it("keeps every edition at both widths within 35 cm and the ink limit", () => {
    for (const haunt of [false, true]) {
      for (const profile of [PROFILE_80MM, PROFILE_58MM]) {
        for (const date of ["2026-12-01", "2026-12-08", "2026-12-25"]) {
          const r = buildPaper(input({ date, haunt, budgetCm: 35 }), profile, realKit, CAPS_NONE);
          expect(r.ok).toBe(true);
          if (!r.ok) continue;
          expect(r.lengthCm, `${date} ${haunt} ${profile.printer.paperWidth}`).toBeLessThanOrEqual(35);
          const drawn = render(r.page, profile.printer);
          expect(drawn.ok).toBe(true);
          if (drawn.ok) expect(inkReport(drawn.bitmap).withinLimit).toBe(true);
        }
      }
    }
  }, 120_000);

  // Feature: paper-extras, Property 6: The Extras are cut first and change nothing else
  it("cuts the riddle before any older section in the Haunt, and the tarot card after them (spec haunt-card-priority)", () => {
    // Spec paper-calm: On this day goes first of all.
    expect(CUT_ORDER.slice(0, 4)).toEqual(["onThisDay", "saying", "tarot", "riddle"]);
    const full = buildPaper(input({ haunt: true }), PROFILE_58MM, realKit, CAPS_NONE);
    expect(full.ok).toBe(true);
    if (!full.ok) return;
    // A budget just under the full length removes only the Extras, never an older section.
    for (let cm = Math.floor(full.lengthCm); cm >= Math.floor(full.lengthCm) - 12; cm -= 1) {
      const r = buildPaper(input({ haunt: true, budgetCm: cm }), PROFILE_58MM, realKit, CAPS_NONE);
      expect(r.ok).toBe(true);
      if (!r.ok) continue;
      const removed = r.fits.filter((f) => f.reason === "Over the length budget.").map((f) => f.part);
      const old = removed.filter((p) => p !== "riddle" && p !== "tarot" && p !== "saying" && p !== "onThisDay");
      if (old.length > 0) expect(removed, `budget ${cm}`).toContain("riddle");
      if (removed.includes("tarot")) expect(removed.includes("riddle") && removed.includes("onThisDay"), `budget ${cm}`).toBe(true);
    }
  }, 120_000);
});
