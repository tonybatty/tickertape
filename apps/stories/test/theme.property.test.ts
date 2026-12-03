import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { PALETTE, TEXT_PAIRS, contrast } from "../src/theme.js";

const css = readFileSync(fileURLToPath(new URL("../src/style.css", import.meta.url)), "utf8");
const tokens = readFileSync(fileURLToPath(new URL("../../../kit/web/src/newspaper.css", import.meta.url)), "utf8");
// The light look's token for each colour of the page (machine-stories spec).
const TOKEN: Record<keyof typeof PALETTE, string> = { page: "--tt-desk", machine: "--tt-enamel", ink: "--tt-text", accent: "--tt-warn", button: "--tt-key", buttonInk: "--tt-key-text" };

// Feature: story-dispenser, Property 20: Every pair of colours reads. Validates: Requirement 10.4
describe("Property 20: Every pair of colours reads", () => {
  it("has a contrast of at least 4.5 for every text pair", () => {
    for (const [text, background] of TEXT_PAIRS) {
      expect(contrast(PALETTE[text], PALETTE[background]), `${text} on ${background}`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("works out the extremes", () => {
    expect(contrast("#000000", "#ffffff")).toBeCloseTo(21, 5);
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 0xffffff }), (n) => {
        const hex = "#" + n.toString(16).padStart(6, "0");
        expect(contrast(hex, hex)).toBeCloseTo(1, 10);
      }),
      { numRuns: 100 },
    );
  });

  it("uses the hex values of PALETTE as the light tokens of newspaper.css", () => {
    const light = /:root,\s*\[data-look="light"\]\s*\{[^}]*\}/.exec(tokens)![0];
    for (const [name, value] of Object.entries(PALETTE)) {
      expect(light, name).toContain(`${TOKEN[name as keyof typeof PALETTE]}: ${value};`);
    }
  });

  it("fetches nothing and has no scroll box on the Machine", () => {
    expect(css).not.toMatch(/@import|url\((?!["']?data:)/);
    const machine = /\.machine\s*\{[^}]*\}/.exec(css)![0];
    const area = /\.paper-area\s*\{[^}]*\}/.exec(css)![0];
    expect(machine + area).not.toMatch(/overflow|max-height|\bheight:/);
  });
});
