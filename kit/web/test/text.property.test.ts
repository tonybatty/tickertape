import fc from "fast-check";
import { describe, expect, test } from "vitest";
import { ERROR_TEXT, FAILURE_REASONS, SCREEN_TEXT, fillText, mergeText } from "../src/index.js";

// Feature: browser-printing, Property 25: Screen text follows the style rules
// Validates: Requirements 15.2, 15.3, 15.5, 15.6

const US_SPELLINGS = ["center", "color", "meter", "gray", "favorite"];
const BANNED = ["\u2014", "\u2013", "!", "null", "undefined", "error", "exception", "{"];

/** Text a visitor can see. A `{name}` slot in a template is allowed, because fillText replaces it. */
function problems(text: string, { template }: { template: boolean }): string[] {
  const visible = template ? text.replace(/\{[A-Za-z]+\}/g, "") : text;
  const lower = visible.toLowerCase();
  return [...BANNED, ...US_SPELLINGS].filter((word) => lower.includes(word)).concat(visible.trim() === "" ? ["blank"] : []);
}

const allErrorStrings = FAILURE_REASONS.flatMap((reason) => [ERROR_TEXT[reason].title, ...ERROR_TEXT[reason].steps]);

describe("Property 25: Screen text follows the style rules", () => {
  test("every default string passes the rules", () => {
    const entries = Object.entries(SCREEN_TEXT);
    expect(entries.length).toBeGreaterThan(20);
    for (const [key, value] of entries) expect(problems(value, { template: true }), key).toEqual([]);
  });

  test("every error title and every error step passes the rules", () => {
    expect(allErrorStrings.length).toBeGreaterThan(10);
    for (const text of allErrorStrings) expect(problems(text, { template: false }), text).toEqual([]);
  });

  test("each Failure_Reason has a title and at least two steps", () => {
    for (const reason of FAILURE_REASONS) {
      expect(ERROR_TEXT[reason].title.length).toBeGreaterThan(0);
      expect(ERROR_TEXT[reason].steps.length).toBeGreaterThanOrEqual(2);
    }
  });

  test("fillText with random and missing values leaves no slot, null or undefined", () => {
    const value = fc.oneof(
      fc.integer({ min: -1000, max: 100000 }),
      fc.double({ noNaN: false }),
      fc.stringMatching(/^[A-Za-z0-9 .]{0,10}$/).filter((s) => s.trim() !== ""),
      fc.constant(undefined),
      fc.constant(null),
    );
    fc.assert(
      fc.property(fc.constantFrom(...Object.values(SCREEN_TEXT)), fc.dictionary(fc.constantFrom("percent", "cm", "metres", "other"), value), (template, values) => {
        const filled = fillText(template, values);
        expect(problems(filled, { template: false })).toEqual([]);
      }),
      { numRuns: 200 },
    );
  });

  test("a missing value gives the notAvailable line", () => {
    for (const values of [{}, { percent: undefined }, { percent: null }, { percent: Number.NaN }, { other: 1 }]) {
      expect(fillText("Printing, {percent}% sent.", values)).toBe(`Printing, ${SCREEN_TEXT.notAvailable}% sent.`);
    }
    expect(fillText("Length: {cm} cm", {})).toContain(SCREEN_TEXT.notAvailable);
  });

  test("mergeText replaces known keys and ignores unknown ones", () => {
    fc.assert(
      fc.property(
        fc.dictionary(fc.oneof(fc.constantFrom(...Object.keys(SCREEN_TEXT)), fc.stringMatching(/^zz[a-z]{1,6}$/)), fc.stringMatching(/^[A-Za-z ]{1,12}$/)),
        (overrides) => {
          const merged = mergeText(overrides as Record<string, string>) as Record<string, string>;
          expect(Object.keys(merged).sort()).toEqual(Object.keys(SCREEN_TEXT).sort());
          for (const key of Object.keys(SCREEN_TEXT)) {
            const expected = key in overrides ? overrides[key] : (SCREEN_TEXT as Record<string, string>)[key];
            expect(merged[key]).toBe(expected);
          }
        },
      ),
      { numRuns: 100 },
    );
  });

  test("mergeText returns a new object and leaves the defaults alone", () => {
    const before = { ...SCREEN_TEXT };
    const merged = mergeText({ printButton: "Print slip" });
    expect(merged).not.toBe(SCREEN_TEXT);
    expect(merged.printButton).toBe("Print slip");
    expect(SCREEN_TEXT).toEqual(before);
  });
});
