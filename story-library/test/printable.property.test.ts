import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { unprintableCharacters } from "../src/printable.js";

const font: ReadonlySet<string> = new Set([..."abcdefghijklmnopqrstuvwxyz ABC.,\u00e9\u00e8\u2019"]);
const pool = [..."abcxyz ABC.,\u00e9\u00e8\u2019\n"].concat(["\u2603", "\u00ff", "\u0416", "\u{1F47B}", "@", "#"]);

const hex = (c: string): string => `U+${(c.codePointAt(0) as number).toString(16).toUpperCase().padStart(4, "0")}`;

describe("unprintableCharacters", () => {
  it("Property 16: An unprintable character holds a story back and leaves the text alone", () => {
    // Feature: story-library, Property 16: An unprintable character holds a story back and leaves the text alone
    fc.assert(
      fc.property(fc.array(fc.constantFrom(...pool), { maxLength: 80 }), (chars) => {
        const text = chars.join("");
        const before = text;
        const expected = [...new Set(chars.filter((c) => c !== "\n" && !font.has(c)))]
          .sort((a, b) => (a.codePointAt(0) as number) - (b.codePointAt(0) as number))
          .map(hex);
        const got = unprintableCharacters(text, font);
        return JSON.stringify(got) === JSON.stringify(expected) && text === before;
      }),
      { numRuns: 100 },
    );
  });

  it("writes four or more upper-case hex digits", () => {
    expect(unprintableCharacters("\u00ff\u{1F47B}", new Set())).toEqual(["U+00FF", "U+1F47B"]);
  });
});
