// Feature: morning-paper, Property 17: The story is chosen by the date and never trimmed
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { addDays } from "../../src/receipt/date.js";
import { pickStory, storyLines } from "../../src/receipt/story.js";
import type { Story } from "../../src/stories.js";

const storyArb: fc.Arbitrary<Story> = fc.record({
  id: fc.stringMatching(/^[a-z]{1,8}$/),
  title: fc.constant("A title"),
  author: fc.constant("Someone"),
  translator: fc.option(fc.constant("Someone else"), { nil: null }),
  shelf: fc.constantFrom(1 as const, 3 as const, 5 as const),
  mark: fc.constantFrom("ghost" as const, "dark" as const, "neither" as const),
  markReason: fc.constant("reason"),
  text: fc.array(fc.stringMatching(/^[A-Z][a-z]{1,8}( [a-z]{1,8}){0,10}\.$/), { minLength: 1, maxLength: 5 }).map((ps) => ps.join("\n\n")),
  status: fc.constant("reviewed" as const),
  editionYear: fc.integer({ min: 1800, max: 1950 }),
});
const listArb = fc.uniqueArray(storyArb, { selector: (s) => s.id, maxLength: 10 });
const dateArb = fc.integer({ min: 0, max: 30000 }).map((n) => addDays("2000-01-01", n));

describe("Property 17: The story is chosen by the date and never trimmed", () => {
  it("is stable, takes only shelf 1 (and ghosts when asked), and gives null for none", () => {
    fc.assert(
      fc.property(listArb, dateArb, fc.boolean(), (stories, date, ghostOnly) => {
        const a = pickStory(date, stories, { ghostOnly });
        expect(pickStory(date, [...stories].reverse(), { ghostOnly })).toEqual(a);
        const eligible = stories.filter((s) => s.shelf === 1 && (!ghostOnly || s.mark === "ghost"));
        if (eligible.length === 0) expect(a).toBeNull();
        else {
          expect(a!.shelf).toBe(1);
          if (ghostOnly) {
            expect(a!.mark).toBe("ghost");
            expect(a!.mark).not.toBe("dark");
          }
        }
      }),
      { numRuns: 100 },
    );
  });

  it("chooses each of 7 stories twice over 14 days", () => {
    fc.assert(
      fc.property(dateArb, (start) => {
        const stories = Array.from({ length: 7 }, (_, i) => ({ id: `s${i}`, title: "t", author: "a", translator: null, shelf: 1 as const, mark: "neither" as const, markReason: "", text: "x", status: "reviewed" as const, editionYear: 1900 }));
        const counts = new Map<string, number>();
        for (let d = 0; d < 14; d++) {
          const s = pickStory(addDays(start, d), stories, { ghostOnly: false })!;
          counts.set(s.id, (counts.get(s.id) ?? 0) + 1);
        }
        expect([...counts.values()]).toEqual(Array(7).fill(2));
      }),
      { numRuns: 100 },
    );
  });

  it("keeps the text whole, one paragraph for each block between blank lines", () => {
    fc.assert(
      fc.property(storyArb, (story) => {
        const { paragraphs, credit } = storyLines(story);
        expect(paragraphs.join(" ")).toBe(story.text.split(/\n\s*\n/).join(" ").replace(/\s+/g, " ").trim());
        expect(paragraphs.length).toBe(story.text.split(/\n\s*\n/).length);
        expect(credit).toContain(String(story.editionYear));
        expect(credit).toContain("Public domain");
      }),
      { numRuns: 100 },
    );
  });
});
