import fc from "fast-check";
import { expect, test } from "vitest";
import { LINE_BREAK_CHARACTERS } from "./arbitraries.js";
import { shapeText } from "../../src/layout/text.js";
import { makeFont } from "./fonts.js";

// Feature: receipt-layout, Property 19: Explicit line breaks always start a new Row

const font = makeFont();
const segment = fc.stringMatching(/^[a-z ]{0,25}$/);
const lineBreak = fc.constantFrom(...LINE_BREAK_CHARACTERS);

const lines = (text: string, columns: number) =>
  shapeText([{ text, bold: false }], columns, font, false).lines.map((l) => l.chars.map((c) => c.codePoint).join(""));

test("Property 19: Explicit line breaks always start a new Row", () => {
  fc.assert(
    fc.property(
      fc.array(fc.tuple(segment, lineBreak), { minLength: 1, maxLength: 5 }),
      segment,
      fc.integer({ min: 1, max: 30 }),
      (pairs, tail, columns) => {
        // A CR followed directly by an LF is one break, so skip that accident.
        const parts0 = [...pairs.map(([s]) => s), tail];
        fc.pre(!pairs.some(([, b], i) => b === "\r" && parts0[i + 1] === "" && (pairs[i + 1]?.[1] ?? "").startsWith("\n")));
        fc.pre(!(pairs[pairs.length - 1]![1] === "\r" && tail === ""));
        const text = pairs.map(([s, b]) => s + b).join("") + tail;
        // Each part between breaks wraps on its own; a trailing break adds nothing.
        const parts = [...pairs.map(([s]) => s), tail];
        if (tail === "") parts.pop();
        const expected = parts.flatMap((p) => lines(p, columns));
        expect(lines(text, columns)).toEqual(expected);
      },
    ),
    { numRuns: 200 },
  );
});
