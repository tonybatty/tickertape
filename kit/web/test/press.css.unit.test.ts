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

// Feature: desk-printer. Property 1 (sizes) and Property 2 (parts), Requirements 1 to 5, read from the stylesheet.
describe("colours come from the tokens", () => {
  test("body, brass, lamp and paper use --tt variables, with the light look as fallback", () => {
    expect(rule(".tt-press-body {")).toContain("var(--tt-enamel,");
    expect(rule(".tt-press-body {")).toContain("var(--tt-enamel-low,");
    for (const name of ["tt-brass", "tt-brass-hi", "tt-brass-edge"]) expect(css).toContain(`var(--${name},`);
    expect(rule(".tt-screen-printer.tt-press > .tt-paper {")).toContain("var(--tt-paper,");
    expect(rule(".tt-screen-printer.tt-press {")).toContain("var(--tt-text,");
  });

  test("the lamp is #43c47a when ready and #f0a070 while printing, ", () => {
    expect(css).toMatch(/--tt-lamp-ready:\s*#43c47a/);
    expect(css).toMatch(/--tt-lamp-busy:\s*#f0a070/);
  });
});

describe("the body", () => {
  test("150 px tall on a laptop, 112 px on a phone, paper plus 96 px wide", () => {
    expect(css).toContain("--tt-body-h: calc(150 * var(--tt-u))");
    expect(css).toContain("--tt-side: 96px");
    expect(rule(".tt-press-body {")).toContain("calc(var(--tt-paper-w) + var(--tt-side))");
    const phone = css.slice(css.indexOf("@media (max-width: 600px)"));
    expect(phone.slice(0, phone.indexOf("\n}\n"))).toContain("--tt-u: 0.7467px");
    expect(150 * 0.7467).toBeCloseTo(112, 0);
  });

  test("22 px lid corners and 14 px face corners", () => {
    expect(rule(".tt-press-body {")).toContain("calc(22 * var(--tt-u)) calc(22 * var(--tt-u)) calc(14 * var(--tt-u)) calc(14 * var(--tt-u))");
    expect(rule(".tt-press-lid {")).toContain("calc(22 * var(--tt-u)) calc(22 * var(--tt-u)) 0 0");
  });

  test("the lid is the top 30 percent with a 1 px highlight, over a 2 px seam of a dark and a light line", () => {
    expect(rule(".tt-press-lid {")).toContain("height: 30%");
    expect(rule(".tt-press-lid {")).toContain("inset 0 1px 0");
    const seam = rule(".tt-press-lid::after {");
    expect(seam).toContain("height: 2px");
    expect(seam).toContain("0 1px,");
    expect(seam).toContain("1px 2px");
  });

  test("a desk shadow wider than the body, in layers", () => {
    expect(rule(".tt-press-body::after {")).toContain("left: calc(-18 * var(--tt-u))");
    expect((rule(".tt-press-body {").match(/rgba\(0, 0, 0/g) ?? []).length).toBeGreaterThanOrEqual(3);
  });
});

describe("the parts of the face", () => {
  test("a 13 px plate in the app-name font at the left, the lamp 8 px, the key 36 by 20 with a 10 px word", () => {
    const plate = rule(".tt-press-plate {");
    expect(plate).toContain("left:");
    expect(plate).toContain("13 * var(--tt-u)");
    expect(plate).toContain("var(--tt-font-name,");
    const lamp = rule(".tt-press-lamp {");
    expect(lamp).toContain("width: calc(8 * var(--tt-u))");
    expect(lamp).toContain("height: calc(8 * var(--tt-u))");
    const key = rule(".tt-press-key {");
    expect(key).toContain("width: calc(36 * var(--tt-u))");
    expect(key).toContain("height: calc(20 * var(--tt-u))");
    expect(key).toContain("border: 1px solid var(--tt-key-edge)"); // printer-finish, Requirement 9
    expect(rule(".tt-press-key-label {")).toContain("10 * var(--tt-u)");
  });

  test("the brass band is 8 px with two 8 px screws", () => {
    expect(rule(".tt-press-band {")).toContain("height: calc(8 * var(--tt-u))");
    expect(rule(".tt-press-screw {")).toContain("width: calc(8 * var(--tt-u))");
  });

  // Feature: front-exit-printer, Property 1 (Requirements 1.1 to 1.4).
  test("the slot is in the front face: 10 px tall, 28 px above the foot, paper + 20 px wide, near-black, with a rim in both looks", () => {
    const slot = rule(".tt-press-slot {");
    expect(slot).toContain("bottom: calc(28 * var(--tt-u))");
    expect(slot).toContain("height: calc(10 * var(--tt-u))");
    expect(slot).toContain("#050405");
    expect(slot).toContain("0 0 0 1px var(--tt-slot-rim)");
    expect(css).toContain("--tt-slot-inset: 76px");
    expect(css).toContain("--tt-slot-inset: 17px");
    expect(css.match(/--tt-slot-rim:/g)).toHaveLength(2);
    expect(rule(".tt-press-band {")).toContain("top: calc(98 * var(--tt-u))");
  });

  // Feature: front-exit-printer, Property 2 (Requirements 2.1, 2.5).
  test("an opaque cover over the top of the slot hides the paper's top edge", () => {
    const cover = rule(".tt-press-slot::after {");
    expect(cover).toContain("z-index: 3");
    expect(cover).toContain("height: calc(5 * var(--tt-u))");
    expect(cover).toContain("background: #050405");
    expect(rule(".tt-screen-printer.tt-press > .tt-paper {")).toContain("margin-top: calc(2 * var(--tt-u) - 36 * var(--tt-u));");
    expect(rule(".tt-screen-printer.tt-press > .tt-paper {")).toContain("padding: 30px ");
  });

  // Feature: front-exit-printer, Property 3 (Requirements 2.3, 2.4).
  test("there is no tear bar: no lip rule, no bar colour, and the only pseudo-element drawn on the paper is its torn foot", () => {
    expect(css).not.toContain("tt-press-lip");
    expect(css).not.toContain("--tt-bar-");
    expect(css).not.toContain(".tt-paper::before");
    const paperPseudo = [...css.matchAll(/^([^\n{,]*\.tt-paper(?::has\(canvas\))?::(?:before|after))\s*[{,]/gm)].map((m) => m[1]!.trim());
    expect(paperPseudo).toEqual([".tt-screen-printer.tt-press > .tt-paper:has(canvas)::after"]);
  });

  // Feature: front-exit-printer, Property 3 (Requirement 2.4, 5.1): the only saw-tooth is the receipt's own torn foot, never a part of the printer.
  test("no saw-tooth on the printer: the only conic-gradient mask is the paper's torn foot", () => {
    const uses = [...css.matchAll(/conic-gradient/g)];
    expect(uses).toHaveLength(1);
    expect(rule(".tt-screen-printer.tt-press > .tt-paper:has(canvas)::after {")).toContain("conic-gradient");
    expect(rule(".tt-screen-printer.tt-press::before {")).not.toContain("mask");
    expect(rule(".tt-press-slot {")).not.toContain("mask");
    expect(rule(".tt-press-slot::after {")).not.toContain("mask");
  });

  // Feature: printer-stop, Property 2 (Requirements 2, 3).
  test("an empty paper hangs nothing out", () => {
    const empty = rule(".tt-paper:not(:has(canvas)) {");
    expect(empty).toContain("height: 0");
    expect(empty).toContain("filter: none");
  });

});

// Feature: front-exit-printer, Property 6 (Requirements 3.1, 4.1). The measured parts are in site/scripts/front-exit-checks.ts.
describe("Property 6: the connect button", () => {
  test("it is 44 px tall in the secondary style, with an icon beside the words", () => {
    const button = rule(".tt-row .tt-connect-button {");
    expect(button).toContain("height: 44px");
    expect(button).toContain("display: inline-flex");
    const source = readFileSync(new URL("../src/vue/PrinterRow.ts", import.meta.url), "utf8");
    expect(source).toContain("tt-button tt-button--secondary tt-connect-button");
    expect(source).toContain('"aria-hidden": "true"');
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
    expect(css.slice(open)).toMatch(/\.tt-press-lamp\[data-lamp="printing"\]::before\s*\{\s*(\/\*[^*]*\*\/\s*)?animation:/);
  });
});

describe("no new typeface", () => {
  test("no font file, no url() and no import", () => {
    expect(css).not.toMatch(/@font-face/);
    expect(css).not.toMatch(/url\(/);
    expect(css).not.toMatch(/@import/);
  });
});

// Feature: no-sound. Property 2 (Requirement 1.2).
describe("no sound control", () => {
  test("the stylesheet has no sound rule", () => {
    expect(css).not.toMatch(/sound/i);
  });
});

// Feature: panel-and-status, Property 5 (requirement 2.1 to 2.3): the status line is never cut and has a fixed height.
describe("the status line rules", () => {
  const rules = [...css.matchAll(/\.tt-row \.tt-status \{([^}]*)\}/g)].map((m) => m[1]).join("\n");
  test("no ellipsis, no clamp, no nowrap, no hidden overflow, its own line, a fixed height", () => {
    expect(css).not.toMatch(/text-overflow:\s*ellipsis/);
    expect(css).not.toMatch(/line-clamp/);
    expect(rules).not.toMatch(/nowrap|overflow/);
    expect(rules).toMatch(/flex:\s*1 1 0/);
    expect(rules).toMatch(/height:\s*40px/);
  });
});

// Spec calm-row (Requirements 1.1, 3.1): the row is as wide as the printer body, and the settings button is 44 px.
describe("the calm row rules", () => {
  test("the row has the printer body's width sum and a 44 px settings button", () => {
    expect(rule(".tt-row {")).toContain("calc(min(var(--tt-natural-w, 440px), 100% - var(--tt-side)) + var(--tt-side))");
    const gear = rule(".tt-row .tt-settings-button {");
    expect(gear).toContain("width: 44px");
    expect(gear).toContain("height: 44px");
    expect(css).not.toContain(".tt-change");
    expect(css).not.toContain(".tt-printer-line");
  });
});
