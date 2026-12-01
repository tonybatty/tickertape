import fc from "fast-check";
import { describe, it } from "vitest";
import { countWords } from "../src/words.js";

const wordToken = fc.stringMatching(/^[A-Za-z0-9]{1,8}$/);
const punctToken = fc.stringMatching(/^[.,;:!?'"()_*]{1,4}$/);
const separator = fc.constantFrom(" ", "\n", "\t", "\u2014", "\u2013", " \u2014 ", "  ");

describe("words", () => {
  it("Property 1: Words are counted by the one rule", () => {
    // Feature: story-library, Property 1: Words are counted by the one rule
    fc.assert(
      fc.property(
        fc.array(fc.tuple(fc.boolean(), wordToken, punctToken), { maxLength: 60 }),
        fc.array(separator, { minLength: 60, maxLength: 60 }),
        (items, seps) => {
          const tokens = items.map(([isWord, w, p]) => (isWord ? w : p));
          const expected = items.filter(([isWord]) => isWord).length;
          let text = "";
          tokens.forEach((token, i) => {
            if (i > 0) text += seps[i] ?? " ";
            text += token;
          });
          return countWords(text) === expected;
        },
      ),
      { numRuns: 100 },
    );
  });
});
