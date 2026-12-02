import fc from "fast-check";
import { describe, expect, test } from "vitest";
import { fillPage } from "../src/fill-page";

// Feature: site, Property 3: Filling a page keeps every character of a value
// Validates: Requirements 6.2, 6.8, 11.4
const decode = (text: string): string =>
  text.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&");

const PAGE = "<p>%ONE%</p><pre>%TWO%</pre>";
const arbValue = fc.oneof(
  fc.string({ minLength: 1 }),
  fc.constantFrom("<script>x</script>", "a & b", 'say "hi"', "it's", "%TWO%", "%ONE% and %TWO%", "line\nbreak", "&lt;"),
  fc.array(fc.constantFrom("<", ">", "&", '"', "'", "%ONE%", "\n", "x"), { minLength: 1 }).map((parts) => parts.join("")),
);

describe("Property 3: filling a page keeps every character of a value", () => {
  test("the placed text decodes to the value, with no raw < and no second fill", () => {
    fc.assert(
      fc.property(arbValue, arbValue, (one, two) => {
        const filled = fillPage(PAGE, { "%ONE%": one, "%TWO%": two });
        expect(filled.ok).toBe(true);
        if (!filled.ok) return;
        const [, first, second] = /^<p>([\s\S]*)<\/p><pre>([\s\S]*)<\/pre>$/.exec(filled.html)!;
        expect(decode(first!)).toBe(one);
        expect(decode(second!)).toBe(two);
        expect(first).not.toContain("<");
        expect(second).not.toContain("<");
      }),
      { numRuns: 200 },
    );
  });

  test("a missing token, a leftover token and an empty value each fail and name the token", () => {
    fc.assert(
      fc.property(fc.string({ minLength: 1 }), (value) => {
        const missing = fillPage(PAGE, { "%ONE%": value, "%TWO%": value, "%THREE%": value });
        expect(missing.ok).toBe(false);
        if (!missing.ok) expect(missing.message).toContain("%THREE%");
        const leftover = fillPage(PAGE, { "%ONE%": value });
        expect(leftover.ok).toBe(false);
        if (!leftover.ok) expect(leftover.message).toContain("%TWO%");
        const empty = fillPage(PAGE, { "%ONE%": value, "%TWO%": "" });
        expect(empty.ok).toBe(false);
        if (!empty.ok) expect(empty.message).toContain("%TWO%");
      }),
      { numRuns: 100 },
    );
  });
});
