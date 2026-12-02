import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { chunkParagraph, paragraphsOf, splitFirstParagraph } from "../src/receipt/paragraphs.js";

// Feature: story-dispenser, Property 16: Splitting the first paragraph loses nothing. Validates: Requirements 6.3, 6.6
const word = fc.stringMatching(/^[a-z"'\u201C]{1,14}$/);
const piece = fc.tuple(word, fc.constantFrom("", "", "", ".", "!", "?", ".\"", "?\u201D"));
const paragraph = fc.array(piece, { minLength: 1, maxLength: 200 }).map((ps) => ps.map(([w, e]) => w + e).join(" "));

describe("Property 16: Splitting the first paragraph loses nothing", () => {
  it("keeps every word, in order, inside the limit", () => {
    fc.assert(
      fc.property(paragraph, fc.integer({ min: 20, max: 700 }), (text, limit) => {
        const { cap, rest } = splitFirstParagraph(text, limit);
        if (text.length <= limit) {
          expect(cap).toBe(text);
          expect(rest).toBe("");
          return;
        }
        expect(cap.length).toBeLessThanOrEqual(limit);
        expect(cap.length).toBeGreaterThan(0);
        expect(cap.startsWith(" ") || cap.endsWith(" ")).toBe(false);
        expect(rest.startsWith(" ")).toBe(false);
        expect(rest === "" ? cap : cap + " " + rest).toBe(text);
      }),
      { numRuns: 200 },
    );
  });

  it("cuts at a sentence end when the start holds one, else at a word end", () => {
    const text = "One two three. Four five six seven eight nine ten.";
    expect(splitFirstParagraph(text, 30)).toEqual({ cap: "One two three.", rest: "Four five six seven eight nine ten." });
    expect(splitFirstParagraph("a b c d e f g h i j k l m n o p", 20)).toEqual({ cap: "a b c d e f g h i j", rest: "k l m n o p" });
    expect(splitFirstParagraph('He said "go." Then he left the house and did not come back.', 20)).toEqual({
      cap: 'He said "go."',
      rest: "Then he left the house and did not come back.",
    });
    expect(splitFirstParagraph("Why? Because!", 100)).toEqual({ cap: "Why? Because!", rest: "" });
    expect(splitFirstParagraph("Is it so? Yes it is, and it was so.", 12)).toEqual({ cap: "Is it so?", rest: "Yes it is, and it was so." });
    expect(splitFirstParagraph("Wow! Now we go on from here to there.", 8)).toEqual({ cap: "Wow!", rest: "Now we go on from here to there." });
  });

  it("splits the text at a blank line", () => {
    expect(paragraphsOf("a\n\nb")).toEqual(["a", "b"]);
    expect(paragraphsOf("a\n\n\n\nb")).toEqual(["a", "b"]);
  });

  it("cuts any long paragraph into pieces within the text line limit, losing nothing", () => {
    fc.assert(
      fc.property(paragraph, fc.integer({ min: 20, max: 300 }), (text, limit) => {
        const pieces = chunkParagraph(text, limit);
        expect(pieces.every((p) => p.length <= limit)).toBe(true);
        expect(pieces.join(" ")).toBe(text);
      }),
      { numRuns: 100 },
    );
  });
});
