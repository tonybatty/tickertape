import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";

// Feature: press-on-screen. Properties 4, 5, 7 and 8, read from the Stylesheet itself.
const css = readFileSync(new URL("../src/press.css", import.meta.url), "utf8");

const colour = (name: string): string => {
  const match = new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})\\b`).exec(css);
  if (match === null) throw new Error(`--${name} is not a #rrggbb colour in press.css`);
  return match[1]!;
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

describe("Property 4: text is readable", () => {
  test("every text and background pair is 4.5 to 1 or better", () => {
    const pairs = [
      ["room-ink", "room"],
      ["haunt-room-ink", "haunt-room"],
      ["lamp-ink", "lamp-plate"],
      ["lamp-ink", "lamp-plate-busy"],
    ] as const;
    for (const [fg, bg] of pairs) expect(contrast(colour(fg), colour(bg)), `${fg} on ${bg}`).toBeGreaterThanOrEqual(4.5);
  });
});

describe("Property 7: the haunt press stays visible", () => {
  test("the iron and both bulbs are 3 to 1 or better against the dark room", () => {
    for (const part of ["iron", "bulb-ready", "bulb-busy"] as const) {
      expect(contrast(colour(part), colour("haunt-room")), part).toBeGreaterThanOrEqual(3);
    }
  });
});

describe("Property 5: reduced motion moves nothing", () => {
  test("every animation and transition sits inside the no-preference block", () => {
    const open = css.indexOf("@media (prefers-reduced-motion: no-preference)");
    expect(open).toBeGreaterThan(-1);
    // The block is the last thing in the file, so it runs to the end.
    const outside = css.slice(0, open);
    expect(outside).not.toMatch(/\banimation(-name)?\s*:/);
    expect(outside).not.toMatch(/\btransition\s*:/);
    expect(css.slice(open)).toMatch(/\banimation\s*:/);
  });
});

describe("Property 8: no new typeface", () => {
  test("no font file, no url() and no import", () => {
    expect(css).not.toMatch(/@font-face/);
    expect(css).not.toMatch(/url\(/);
    expect(css).not.toMatch(/@import/);
  });
});
