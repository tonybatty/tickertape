// Feature: morning-paper, Property 23: Every fixed string follows the style rules
import { bodyFont } from "@tickertape/core";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { realKit } from "../../src/kit.js";
import { buildPaper } from "../../src/receipt/build.js";
import { WORDS } from "../../src/receipt/words.js";
import { TEXT } from "../../src/ui/text.js";
import { CAPS_NONE } from "../fakes/fake-kit.js";
import { PROFILES, inputArb } from "../support.js";

function strings(value: unknown, out: string[] = []): string[] {
  if (typeof value === "string") out.push(value);
  else if (Array.isArray(value)) for (const v of value) strings(v, out);
  else if (typeof value === "object" && value !== null) for (const v of Object.values(value)) strings(v, out);
  return out;
}

function checkLine(line: string, where: string): void {
  expect(line.includes("\u2014"), `${where}: ${line}`).toBe(false);
  expect(line.includes("!"), `${where}: ${line}`).toBe(false);
  for (const bad of ["null", "undefined", "NaN"]) expect(new RegExp(`\\b${bad}\\b`).test(line), `${where}: ${line}`).toBe(false);
}

describe("Property 23: Every fixed string follows the style rules", () => {
  it("holds for every line the builders make, at every width and in both editions", () => {
    fc.assert(
      fc.property(inputArb, fc.constantFrom(...PROFILES), fc.boolean(), (input, profile, haunt) => {
        const r = buildPaper({ ...input, haunt, budgetCm: 500 }, profile, realKit, CAPS_NONE);
        expect(r.ok).toBe(true);
        if (!r.ok) return;
        for (const item of r.page.placedItems) {
          if (item.kind !== "text" || item.text === undefined) continue;
          checkLine(item.text, "paper");
          // The random input is plain ASCII, so every character on the paper must be in the body font.
          for (const ch of Array.from(item.text)) expect(bodyFont.characters.has(ch), `${item.text}: ${ch}`).toBe(true);
        }
      }),
      { numRuns: 100 },
    );
  });

  it("holds for every string in ui/text.ts and receipt/words.ts", () => {
    for (const s of [...strings(TEXT), ...strings(WORDS)]) {
      expect(s.trim().length, s).toBeGreaterThan(0);
      checkLine(s, "fixed");
    }
  });
});
