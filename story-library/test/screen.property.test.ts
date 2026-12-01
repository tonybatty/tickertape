import fc from "fast-check";
import { describe, it } from "vitest";
import { screenText } from "../src/screen.js";

const ordinary = fc.stringMatching(/^[a-y]{1,6}$/);
const term = fc.stringMatching(/^[a-z]{2,8}$/);
const around = fc.constantFrom(" ", "_", "-", "\u2014", "\u2013", ",", ".", '"', "\u201c", "(", ";");

function scramble(s: string, flips: boolean[]): string {
  return [...s].map((c, i) => (flips[i % flips.length] ? c.toUpperCase() : c)).join("");
}

describe("screenText", () => {
  it("Property 15: Screening finds whole words and changes nothing", () => {
    // Feature: story-library, Property 15: Screening finds whole words and changes nothing
    fc.assert(
      fc.property(
        fc.array(fc.array(ordinary, { minLength: 1, maxLength: 6 }), { minLength: 1, maxLength: 5 }),
        term,
        fc.nat(),
        fc.array(fc.boolean(), { minLength: 1, maxLength: 8 }),
        around,
        around,
        (lineWords, t, at, flips, before, after) => {
          // Words of ordinary letters never hold the term whole, because ordinary words stop at 'y' and the term is a-z;
          // so remove any accidental whole-word match first.
          const lines = lineWords.map((ws) => ws.filter((w) => w !== t));
          const target = at % lines.length;
          const inserted = lines.map((ws, i) =>
            i === target ? `${ws.join(" ")}${before}${scramble(t, flips)}${after}${ws.join(" ")}` : ws.join(" "),
          );
          const text = inserted.join("\n");
          const copy = text;
          const hits = screenText(text, [t]);
          const found = hits.some((h) => h.line === target + 1 && h.term === t);
          return found && text === copy;
        },
      ),
      { numRuns: 100 },
    );
  });

  it("Property 15: a term inside a longer word is no hit", () => {
    // Feature: story-library, Property 15: Screening finds whole words and changes nothing
    fc.assert(
      fc.property(term, fc.stringMatching(/^[a-z]{1,4}$/), fc.stringMatching(/^[a-z]{0,4}$/), (t, left, right) => {
        const text = `a ${left}${t}${right} b`;
        const whole = text.split(" ")[1] as string;
        if (whole === t) return true;
        return screenText(text, [t]).length === 0;
      }),
      { numRuns: 100 },
    );
  });

  it("Property 15: a curly apostrophe is read as a straight one", () => {
    // Feature: story-library, Property 15: Screening finds whole words and changes nothing
    fc.assert(
      fc.property(term, (t) => {
        const entry = `${t}'s`;
        return screenText(`so ${t}\u2019s here`, [entry]).length === 1 && screenText(`so ${t}'s here`, [entry]).length === 1;
      }),
      { numRuns: 100 },
    );
  });
});
