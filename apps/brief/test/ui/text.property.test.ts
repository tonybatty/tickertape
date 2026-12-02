// Feature: morning-paper, Property 23: Every fixed string follows the style rules
import { bodyFont } from "@tickertape/core";
import { describe, expect, it } from "vitest";
import { WORDS } from "../../src/receipt/words.js";
import { TEXT } from "../../src/ui/text.js";

function strings(value: unknown, out: string[] = []): string[] {
  if (typeof value === "string") out.push(value);
  else if (Array.isArray(value)) for (const v of value) strings(v, out);
  else if (typeof value === "object" && value !== null) for (const v of Object.values(value)) strings(v, out);
  return out;
}

const BUTTONS = [TEXT.printPaper, TEXT.useLocation, TEXT.addTodo, TEXT.remove];
const VERBS = ["Print", "Use", "Add", "Remove"];

describe("Property 23: Every fixed string follows the style rules", () => {
  it("has no em dash, no exclamation mark, no blanks, and prints in the body font", () => {
    for (const s of [...strings(TEXT), ...strings(WORDS)]) {
      expect(s.trim().length, s).toBeGreaterThan(0);
      expect(s.includes("\u2014"), s).toBe(false);
      expect(s.includes("!"), s).toBe(false);
      for (const bad of ["null", "undefined", "NaN"]) expect(new RegExp(`\\b${bad}\\b`).test(s), s).toBe(false);
    }
    for (const s of strings(WORDS)) for (const ch of Array.from(s)) expect(bodyFont.characters.has(ch), `${s}: ${ch}`).toBe(true);
    BUTTONS.forEach((label, i) => expect(label.startsWith(VERBS[i]!)).toBe(true));
  });
});
