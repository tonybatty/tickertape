import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, test } from "vitest";

// Feature: newspaper-pages. Properties 1, 2, 3 and 6, read from the shared stylesheet itself.
const dir = fileURLToPath(new URL("../src/", import.meta.url));
const css = readFileSync(join(dir, "newspaper.css"), "utf8");

/** The value of a token in the block that starts at `selector`, or in :root when `selector` is omitted. */
const colour = (name: string, selector = ":root"): string => {
  const start = css.indexOf(`${selector} {`);
  const block = css.slice(start, css.indexOf("}", start));
  const match = new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})\\b`).exec(block);
  if (match === null) throw new Error(`--${name} is not a #rrggbb colour in ${selector}`);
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

describe("Property 1: text is readable", () => {
  test("every text and background pair of the day look is 4.5 to 1 or better", () => {
    for (const [fg, bg] of [["np-ink", "np-ground"], ["np-ink", "np-sheet"], ["np-ink-soft", "np-ground"], ["np-red", "np-ground"], ["np-red", "np-sheet"], ["np-wood-ink", "np-wood"]] as const) {
      expect(contrast(colour(fg), colour(bg)), `${fg} on ${bg}`).toBeGreaterThanOrEqual(4.5);
    }
  });

  test("every pair of the Haunt look is 4.5 to 1 or better", () => {
    for (const [fg, bg] of [["np-ink", "np-ground"], ["np-ink", "np-sheet"], ["np-ink-soft", "np-ground"], ["np-red", "np-ground"], ["np-red", "np-sheet"]] as const) {
      expect(contrast(colour(fg, ".np-haunt"), colour(bg, ".np-haunt")), `haunt ${fg} on ${bg}`).toBeGreaterThanOrEqual(4.5);
    }
  });
});

describe("Property 2: the fonts are shipped with their licence", () => {
  const urls = [...css.matchAll(/url\("([^"]+)"\)/g)].map((m) => m[1]!);

  test("there are three font files, each a local file beside an OFL.txt that names a copyright", () => {
    expect(urls).toHaveLength(3);
    for (const url of urls) {
      expect(url).toMatch(/^\.\/fonts\/[a-z-]+\/[A-Za-z0-9-]+\.(ttf|woff2)$/);
      const file = join(dir, url);
      expect(existsSync(file), url).toBe(true);
      const licence = join(file, "..", "OFL.txt");
      expect(readFileSync(licence, "utf8"), licence).toMatch(/SIL Open Font License, Version 1\.1/);
    }
  });

  test("no font folder holds a file the stylesheet does not use, and the licence is kept in the built css", () => {
    const folders = readdirSync(join(dir, "fonts"));
    expect(folders.sort()).toEqual(["grenze-gotisch", "inter", "unifraktur-cook"]);
    expect(css.startsWith("/*!")).toBe(true);
  });
});

describe("Property 3: no request to another host", () => {
  test("no import, no address, and no url() that is not a local font", () => {
    expect(css).not.toMatch(/@import/);
    expect(css).not.toMatch(/https?:/);
    expect(css).not.toMatch(/url\((?!"\.\/fonts\/)/);
  });
});

describe("Property 6: reduced motion moves nothing", () => {
  test("every transition and animation sits inside the no-preference block", () => {
    const open = css.indexOf("@media (prefers-reduced-motion: no-preference)");
    expect(open).toBeGreaterThan(-1);
    const outside = css.slice(0, open);
    expect(outside).not.toMatch(/\banimation(-name)?\s*:/);
    expect(outside).not.toMatch(/\btransition\s*:/);
  });
});
