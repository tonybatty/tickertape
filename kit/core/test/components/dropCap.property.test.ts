import fc from "fast-check";
import { expect, test } from "vitest";
import { dropCap } from "../../src/components/dropCap.js";
import { TEST_WIDTHS } from "./describeComponent.js";
import { pageOf, readingTextOf, rowsOf, textItems } from "./helpers.js";

const PUNCTUATION = ['"', "'", "\u201C", "\u2018", "(", "\u2026", "-"] as const;
const letter = fc.constantFrom(..."abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ");
const body = fc.string({ unit: fc.constantFrom(..."abcdefghijklmnopqrstuvwxyz 0123456789,.!?"), minLength: 0, maxLength: 120 });
const prefixes = fc.array(fc.constantFrom(...PUNCTUATION), { minLength: 0, maxLength: 3 }).map((marks) => marks.join(""));

// Feature: component-library, Property 10: A drop cap sets a letter and never a quotation mark
test("Property 10: the title Role cell holds exactly the first letter, with the punctuation before it in the body Role", () => {
  fc.assert(
    fc.property(fc.constantFrom(...TEST_WIDTHS), prefixes, letter, body, (width, prefix, first, rest) => {
      const text = `${prefix}${first}${rest}`;
      const page = pageOf(dropCap, { text }, width);
      const bold = textItems(page).filter((item) => item.bold);
      // Everyday skin: only the title Role is bold.
      expect(bold.map((item) => item.text)).toEqual([first]);
      const row = rowsOf(page)[0]!;
      expect(row.startsWith(`${prefix}${first}`)).toBe(true);
      if (prefix !== "") {
        const before = textItems(page).filter((item) => !item.bold && item.x < bold[0]!.x);
        expect(before.map((item) => item.text).join("")).toBe(prefix);
      }
    }),
    { numRuns: 100 },
  );
});

test("Property 10: text that starts with a digit, has more than three punctuation marks or has no letter is printed whole with no cap", () => {
  const plain = fc.oneof(
    fc.tuple(fc.constantFrom(..."0123456789"), body).map(([digit, rest]) => `${digit}${rest}`),
    fc.tuple(fc.array(fc.constantFrom(...PUNCTUATION), { minLength: 4, maxLength: 8 }), letter, body).map(([marks, first, rest]) => `${marks.join("")}${first}${rest}`),
    fc.array(fc.constantFrom(...PUNCTUATION, " ", "1"), { minLength: 1, maxLength: 12 }).map((marks) => marks.join("")),
  );
  fc.assert(
    fc.property(fc.constantFrom(...TEST_WIDTHS), plain, (width, text) => {
      fc.pre(text.trim().length > 0);
      const page = pageOf(dropCap, { text }, width);
      expect(textItems(page).some((item) => item.bold)).toBe(false);
      expect(readingTextOf(page)).toBe(text.replace(/\s/g, "").toLowerCase());
    }),
    { numRuns: 100 },
  );
});
