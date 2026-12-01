import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { extractLines } from "../src/text.js";

const alphabet = ["alpha", "beta", "gamma", "delta", "  indented", "THE RAVEN"];
const lineArb = fc.constantFrom(...alphabet);
const fileLines = fc.array(lineArb, { minLength: 2, maxLength: 30 });

function occurrenceAt(lines: readonly string[], index: number): number {
  let n = 0;
  for (let i = 0; i <= index; i += 1) if (lines[i] === lines[index]) n += 1;
  return n;
}

describe("extractLines", () => {
  it("Property 6: Extraction returns exactly the lines between the markers", () => {
    // Feature: story-library, Property 6: Extraction returns exactly the lines between the markers
    fc.assert(
      fc.property(
        fileLines,
        fc.nat(),
        fc.nat(),
        fc.constantFrom("\n", "\r\n", "\r"),
        fc.boolean(),
        (lines, a, b, eol, bom) => {
          const i = a % lines.length;
          const j = b % lines.length;
          const [s, e] = i < j ? [i, j] : [j, i];
          fc.pre(s < e);
          const file = (bom ? "\uFEFF" : "") + lines.join(eol);
          const result = extractLines(
            file,
            { line: lines[s] as string, occurrence: occurrenceAt(lines, s) },
            { line: lines[e] as string, occurrence: occurrenceAt(lines, e) },
          );
          return result.ok && JSON.stringify(result.lines) === JSON.stringify(lines.slice(s + 1, e));
        },
      ),
      { numRuns: 100 },
    );
  });

  it("Property 6: a missing marker, a high occurrence or a reversed pair is a failure that names the marker", () => {
    // Feature: story-library, Property 6: Extraction returns exactly the lines between the markers
    fc.assert(
      fc.property(fileLines, (lines) => {
        const file = lines.join("\n");
        const first = lines[0] as string;
        const missing = extractLines(file, { line: "NOT IN THE FILE", occurrence: 1 }, { line: first, occurrence: 1 });
        const missingEnd = extractLines(file, { line: first, occurrence: 1 }, { line: "ALSO ABSENT", occurrence: 1 });
        const high = extractLines(file, { line: first, occurrence: 99 }, { line: first, occurrence: 1 });
        const reversed = extractLines(file, { line: first, occurrence: 1 }, { line: first, occurrence: 1 });
        return (
          !missing.ok && missing.message.includes("NOT IN THE FILE") &&
          !missingEnd.ok && missingEnd.message.includes("ALSO ABSENT") &&
          !high.ok && high.message.includes(first) &&
          !reversed.ok && reversed.message.includes(first)
        );
      }),
      { numRuns: 100 },
    );
  });

  it("does not trim marker lines", () => {
    const result = extractLines("a  \nb\nc", { line: "a", occurrence: 1 }, { line: "c", occurrence: 1 });
    expect(result.ok).toBe(false);
  });
});
