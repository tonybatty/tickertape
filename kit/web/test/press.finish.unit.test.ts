import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";

// Feature: printer-finish, Properties 4 to 7 (Requirements 7 to 14), read from the stylesheet. The measured parts are in site/scripts/press-finish-checks.ts.
const css = readFileSync(new URL("../src/press.css", import.meta.url), "utf8");

const rule = (selector: string): string => {
  const start = css.indexOf(selector);
  expect(start, selector).toBeGreaterThan(-1);
  return css.slice(css.indexOf("{", start), css.indexOf("}", start));
};
const channel = (v: number): number => {
  const c = v / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};
const luminance = (hex: string): number => {
  const n = Number.parseInt(hex.slice(1), 16);
  return 0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255);
};
const contrast = (a: string, b: string): number => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
};
const variable = (name: string, from: number): string => new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})`).exec(css.slice(from))![1]!;
const dark = css.indexOf('[data-look="dark"] .tt-screen-printer.tt-press,');

// Feature: printer-finish, Property 5 (Requirements 7, 8)
describe("Property 5: the tear edge", () => {
  test("teeth 6 px wide and 3 px deep under the paper, and the tear buttons in one row", () => {
    const edge = rule(".tt-screen-printer.tt-press > .tt-paper:has(canvas)::after {");
    expect(edge).toContain("height: 3px");
    expect(edge).toContain("6px 100%");
    const row = rule(".tt-press-tears {");
    expect(row).toContain("justify-content: center");
    expect(row).toContain("flex-wrap: wrap");
    expect(row).toContain("gap: 8px");
    expect(row).toContain("margin-top: 16px");
    expect(rule(".tt-press-tears .tt-button--secondary {")).toContain("height: 44px");
  });
});

// Feature: printer-finish, Property 6 (Requirements 9 to 11)
describe("Property 6: the front details", () => {
  test("the Feed key and the printing lamp have the colours of the request, in both looks", () => {
    expect(variable("tt-key-face", 0)).toBe("#e6dfd1");
    expect(variable("tt-key-edge", 0)).toBe("#b9b0a0");
    expect(variable("tt-key-face", dark)).toBe("#2c2830");
    expect(css.slice(dark)).toContain("--tt-key-edge: rgba(255, 255, 255, 0.1)");
    expect(variable("tt-lamp-busy", 0)).toBe("#e07a3c");
    expect(variable("tt-lamp-busy", dark)).toBe("#f0a070");
  });

  test("the name plate text has at least 3 to 1 against the plate in both looks", () => {
    expect(contrast(variable("tt-plate-text", 0), variable("tt-plate-face", 0))).toBeGreaterThanOrEqual(3);
    expect(contrast(variable("tt-plate-text", dark), variable("tt-plate-face", dark))).toBeGreaterThanOrEqual(3);
  });

  test("the lamps glow 0 0 6px 2px in their own colour at 60 percent, and pulse to 45 percent every 1200 ms only without reduced motion", () => {
    expect(rule(".tt-press-lamp::before {")).toContain("0 0 6px 2px color-mix(in srgb, var(--tt-lamp-ready) 60%, transparent)");
    expect(rule('.tt-press-lamp[data-lamp="printing"]::before {')).toContain("0 0 6px 2px color-mix(in srgb, var(--tt-lamp-busy) 60%, transparent)");
    const block = css.slice(css.indexOf("@media (prefers-reduced-motion: no-preference)"));
    expect(block).toContain("tt-bulb-glow 1200ms");
    expect(block).toContain("opacity: 0.45");
    expect(css.slice(0, css.indexOf("@media (prefers-reduced-motion: no-preference)"))).not.toContain("animation:");
  });
});

// Feature: printer-finish, Property 7 (Requirements 12 to 14)
describe("Property 7: the tongue", () => {
  test("a 24 px tongue with a straight foot hangs under the body before the first print", () => {
    const tongue = rule(".tt-screen-printer.tt-press::before {");
    expect(tongue).toContain("+ 24px");
    expect(tongue).toContain("z-index: 1");
    expect(tongue).not.toMatch(/mask|conic-gradient/);
  });

  // Feature: front-exit-printer, Property 8 (Requirement 5.1): the tongue never moves, so it cannot read as a second receipt.
  test("the tongue does not animate and goes at once, in every motion setting, when the paper holds canvases", () => {
    expect(css).not.toContain("tt-tongue-out");
    expect(rule(".tt-screen-printer.tt-press::before {")).not.toMatch(/animation|transform|opacity/);
    expect(rule(".tt-screen-printer.tt-press:has(> .tt-paper canvas)::before {")).toContain("visibility: hidden");
  });
});
