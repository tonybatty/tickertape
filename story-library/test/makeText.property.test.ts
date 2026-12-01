import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { makeText } from "../src/text.js";
import { countWords } from "../src/words.js";

const word = fc.stringMatching(/^[A-Za-z.,;'\u2014\u00e9]{1,8}$/);
const line = fc
  .tuple(fc.stringMatching(/^ {0,6}$/), fc.array(word, { minLength: 1, maxLength: 6 }), fc.stringMatching(/^ {0,3}$/))
  .map(([lead, words, trail]) => lead + words.join(" ") + trail);
const paragraph = fc.array(line, { minLength: 1, maxLength: 4 });
const paragraphs = fc.array(paragraph, { minLength: 0, maxLength: 6 });
const blanks = fc.constantFrom([""], ["", ""], ["  "], ["\t", ""]);

function layout(paras: string[][], gaps: readonly (readonly string[])[], insert: (index: number) => string[]): string[] {
  const lines: string[] = [];
  paras.forEach((p, i) => {
    if (i > 0) lines.push(...(gaps[i] ?? [""]));
    lines.push(...insert(i), ...p);
  });
  return lines;
}

function illustration(n: number, w: string): string[] {
  if (n === 1) return [`[Illustration: ${w}]`];
  const first = `[Illustration${"[".repeat(n - 2)}: ${w}`;
  const rest = Array.from({ length: n - 1 }, () => `${w}]`);
  return [first, ...rest];
}

describe("makeText", () => {
  it("Property 3: The joined text keeps every character and every word", () => {
    // Feature: story-library, Property 3: The joined text keeps every character and every word
    fc.assert(
      fc.property(paragraphs, fc.array(blanks, { minLength: 6, maxLength: 6 }), fc.array(fc.constantFrom("", "  "), { maxLength: 3 }), (paras, gaps, edges) => {
        const lines = [...edges.map(() => ""), ...layout(paras, gaps, () => []), ...edges];
        const text = makeText(lines);
        const strip = (s: string): string => s.replace(/\s+/g, "");
        return strip(text) === strip(lines.join("\n")) && countWords(text) === countWords(lines.join("\n"));
      }),
      { numRuns: 100 },
    );
  });

  it("Property 4: Illustration blocks leave and nothing else does", () => {
    // Feature: story-library, Property 4: Illustration blocks leave and nothing else does
    fc.assert(
      fc.property(
        paragraphs,
        fc.array(blanks, { minLength: 6, maxLength: 6 }),
        fc.array(fc.tuple(fc.integer({ min: 1, max: 4 }), fc.stringMatching(/^[a-z]{1,6}$/)), { minLength: 6, maxLength: 6 }),
        (paras, gaps, blocks) => {
          const plain = layout(paras, gaps, () => []);
          const withBlocks = layout(
            paras,
            gaps.map((g) => ["", ...g, ""]),
            (i) => {
              const [n, w] = blocks[i] ?? [1, "x"];
              return i === 0 ? [] : [...illustration(n, w), ""];
            },
          );
          return makeText(withBlocks) === makeText(plain);
        },
      ),
      { numRuns: 100 },
    );
  });

  it("Property 5: Joining is idempotent", () => {
    // Feature: story-library, Property 5: Joining is idempotent
    fc.assert(
      fc.property(paragraphs, fc.array(blanks, { minLength: 6, maxLength: 6 }), (paras, gaps) => {
        const lines = layout(paras, gaps, () => []);
        const once = makeText(lines);
        return makeText(once.split("\n")) === once;
      }),
      { numRuns: 100 },
    );
  });

  it("ends a block on the first balanced line, with nested brackets", () => {
    const lines = ["one", "", "[Illustration: a [b", "c] d]", "", "two"];
    expect(makeText(lines)).toBe("one\n\ntwo");
  });
});
