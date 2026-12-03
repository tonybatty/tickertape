import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";

// Feature: machine-printer (round 6, part 2), read from the Stylesheet itself. Replaces the press-on-screen colour checks.
const css = readFileSync(new URL("../src/press.css", import.meta.url), "utf8");
const frame = readFileSync(new URL("../src/newspaper.css", import.meta.url), "utf8");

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
/** A token from the light or the dark block of newspaper.css. */
const token = (look: "light" | "dark", name: string): string => {
  const start = frame.indexOf(`[data-look="${look}"] {`);
  const block = frame.slice(start, frame.indexOf("}", start));
  const match = new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})`).exec(block);
  if (match === null) throw new Error(`--${name} missing in the ${look} look`);
  return match[1]!;
};
/** The body of the first rule whose selector contains `selector`. */
const rule = (selector: string): string => {
  const start = css.indexOf(selector);
  expect(start, selector).toBeGreaterThan(-1);
  return css.slice(css.indexOf("{", start), css.indexOf("}", start));
};

describe("colours come from the tokens", () => {
  test("body, brass, status light and paper use --tt variables", () => {
    const body = rule(".tt-screen-printer.tt-press::before {");
    for (const name of ["tt-enamel", "tt-enamel-low", "tt-brass", "tt-brass-hi", "tt-brass-edge"]) expect(body).toContain(`var(--${name},`);
    expect(css).toContain("var(--tt-ready,");
    expect(css).toContain("var(--tt-printing,");
    expect(rule(".tt-screen-printer.tt-press > .tt-paper {")).toContain("var(--tt-paper,");
  });

  test("the lip is #1f1b18 in the light look and #050405 in the dark look", () => {
    expect(css).toMatch(/--tt-lip-colour:\s*#1f1b18/);
    expect(css).toMatch(/\[data-look="dark"\][^{]*\{\s*--tt-lip-colour:\s*#050405/);
    expect(rule(`[data-window="on"]::before {`)).toContain("var(--tt-lip-colour)");
  });
});

describe("the resting printer", () => {
  test("80 px body, 24 and 14 px corners, 5 px slot with rounded ends, status text 11 px semibold", () => {
    const body = rule(".tt-screen-printer.tt-press::before {");
    expect(body).toContain("height: 80px");
    expect(body).toContain("border-radius: 24px 24px 14px 14px");
    const slot = rule(`.tt-press:not([data-window="on"])::after {`);
    expect(slot).toContain("height: 5px");
    expect(slot).toContain("border-radius: 3px");
    expect(rule(".tt-press-lamp {")).toContain("font: 600 11px");
  });

  test("a paper with no canvas hangs nothing out of the slot", () => {
    const empty = rule(".tt-paper:not(:has(canvas)) {");
    expect(empty).toContain("height: 0");
    expect(empty).toContain("filter: none");
  });
});

describe("while printing", () => {
  test("no resting slot strip: that rule excludes the window", () => {
    expect(css).toContain(`.tt-screen-printer.tt-press:not([data-window="on"])::after`);
  });

  test("the band is 35 px, paper at 55 percent, black at 32 percent, shown only in the window, outside the paper", () => {
    const band = rule(`[data-window="on"] > .tt-press-band {`);
    expect(band).toContain("height: 35px");
    expect(band).toContain("55%");
    expect(band).toContain("rgba(0, 0, 0, 0.32) 100%");
    expect(band).not.toContain("transform");
    expect(rule(".tt-press-band {")).toContain("display: none");
  });

  test("the body is 67 px with a 6 px lip", () => {
    expect(css).toContain("--tt-body-h: 67px");
    expect(css).toContain("--tt-lip: 6px");
  });
});

describe("status text is readable", () => {
  test("secondary text on the body is 4.5 to 1 or better in both looks", () => {
    for (const look of ["light", "dark"] as const) {
      for (const bg of ["tt-enamel", "tt-enamel-low"]) {
        expect(contrast(token(look, "tt-text-2"), token(look, bg)), `${look} ${bg}`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });
});

describe("reduced motion moves nothing", () => {
  test("every animation and transition sits inside the no-preference block", () => {
    const open = css.indexOf("@media (prefers-reduced-motion: no-preference)");
    expect(open).toBeGreaterThan(-1);
    const outside = css.slice(0, open);
    expect(outside).not.toMatch(/\banimation(-name)?\s*:/);
    expect(outside).not.toMatch(/\btransition\s*:/);
    expect(css.slice(open)).toMatch(/\.tt-press-lamp\[data-lamp="printing"\]::before\s*\{\s*animation:/);
  });
});

describe("no new typeface", () => {
  test("no font file, no url() and no import", () => {
    expect(css).not.toMatch(/@font-face/);
    expect(css).not.toMatch(/url\(/);
    expect(css).not.toMatch(/@import/);
  });
});

// Feature: printer-sound. Property 12 (Requirements 1.3, 1.6).
describe("the sound plate", () => {
  test("it has the lamp's type, sits on the left, and turns amber when on", () => {
    const plate = rule(".tt-press-sound {");
    expect(plate).toContain("left: 24px");
    expect(plate).toContain("font: 600 11px");
    expect(rule(`.tt-press-sound[data-sound="on"] {`)).toContain("var(--tt-printing,");
    expect(plate).toContain("min-height: 44px");
    expect(css).not.toMatch(/\.tt-press-sound[^{]*\{[^}]*animation/);
  });

  test("in the window it moves to the foot with the lamp, and it is not moved as a tear button", () => {
    expect(rule(`[data-window="on"] .tt-press-sound {`)).toContain("bottom: 6px");
    expect(rule("> button.tt-press-sound {")).toContain("margin-top: 0");
  });
});
