import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, test } from "vitest";

// Feature: machine-frame. Properties 1, 2, 4, 5 and 6, read from the stylesheet itself.
const dir = fileURLToPath(new URL("../src/", import.meta.url));
const css = readFileSync(join(dir, "newspaper.css"), "utf8");
const notice = readFileSync(fileURLToPath(new URL("../../../NOTICE", import.meta.url)), "utf8");

/** The text from `opener` to the next closing brace at the start of a line. */
const block = (opener: string): string => {
  const start = css.indexOf(opener);
  if (start < 0) throw new Error(`no block for ${opener}`);
  return css.slice(start, css.indexOf("\n}", start));
};
const light = block('[data-look="light"] {');
const dark = block('[data-look="dark"] {');

const token = (scope: string, name: string): string => {
  const match = new RegExp(`--tt-${name}:\\s*([^;]+);`).exec(scope);
  if (match === null) throw new Error(`--tt-${name} is not set`);
  return match[1]!.trim();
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
// The request states its ratios to one decimal (secondary light is 4.95, stated as 5), so compare at that precision.
const ratio = (a: string, b: string): number => Math.round(contrast(a, b) * 10) / 10;

describe("Property 1: every colour of the request is a token", () => {
  const LIGHT_VALUES: Record<string, string> = {
    desk: "#d8d3ca", "desk-glow": "#ece9e3", "desk-foot": "#c5bfb4", enamel: "#f3eee3", "enamel-low": "#e0d7c5",
    brass: "#b8924f", "brass-hi": "#e6cd93", "brass-edge": "#7a5f30", text: "#23211d", "text-2": "#5b554b",
    field: "#fbf9f4", key: "#2b2723", "key-text": "#f6f1e6", "key-edge": "#0e0c0b", warn: "#9a3b22",
    ready: "#43c47a", printing: "#ffad42", paper: "#faf7f0",
  };
  const DARK_VALUES: Record<string, string> = {
    desk: "#151317", "desk-foot": "#0c0b0d", enamel: "#2a282d", "enamel-low": "#161518", brass: "#8f7b52",
    "brass-hi": "#b9a476", "brass-edge": "#4f4229", text: "#efe7da", "text-2": "#b4ab9c", field: "#1e1c21",
    key: "#f0a070", "key-text": "#1d1006", "key-edge": "#8c4f2a", warn: "#f0a070", ready: "#f0a070", printing: "#f0a070", paper: "#f3eee4",
  };

  test("the light variant has the light values, on :root and on data-look light", () => {
    expect(css).toMatch(/^:root,\n\[data-look="light"\] \{/m);
    for (const [name, value] of Object.entries(LIGHT_VALUES)) expect(token(light, name), name).toBe(value);
  });

  test("the dark variant has the dark values, selected by data-look dark", () => {
    for (const [name, value] of Object.entries(DARK_VALUES)) expect(token(dark, name), name).toBe(value);
    expect(token(dark, "desk-glow")).toBe("rgba(196, 210, 235, 0.16)");
    expect(token(dark, "desk-warm")).toBe("rgba(240, 160, 112, 0.07)");
  });
});

describe("Property 2: the 8 px grid and the content width", () => {
  test("spacing tokens are 8, 16, 24, 32 and 48, content is 1200 with 24 margins, 16 on a phone", () => {
    expect(["1", "2", "3", "4", "6"].map((n) => token(light, `space-${n}`))).toEqual(["8px", "16px", "24px", "32px", "48px"]);
    expect(token(light, "content-max")).toBe("1200px");
    expect(token(light, "margin")).toBe("24px");
    const phone = block("@media (max-width: 600px) {");
    expect(phone).toMatch(/--tt-margin:\s*16px/);
  });
});

describe("Property 4: contrast, computed from the tokens", () => {
  test("text on the desk is 10.8 to 1 (light) and 15 to 1 (dark)", () => {
    expect(ratio(token(light, "text"), token(light, "desk"))).toBeGreaterThanOrEqual(10.8);
    expect(ratio(token(dark, "text"), token(dark, "desk"))).toBeGreaterThanOrEqual(15);
  });

  test("secondary text on the desk is at least 5 to 1 in both", () => {
    expect(ratio(token(light, "text-2"), token(light, "desk"))).toBeGreaterThanOrEqual(5);
    expect(ratio(token(dark, "text-2"), token(dark, "desk"))).toBeGreaterThanOrEqual(5);
  });

  test("primary button text on the key is 13.2 to 1 (light) and 8.8 to 1 (dark)", () => {
    expect(ratio(token(light, "key-text"), token(light, "key"))).toBeGreaterThanOrEqual(13.2);
    expect(ratio(token(dark, "key-text"), token(dark, "key"))).toBeGreaterThanOrEqual(8.8);
  });
});

describe("Property 5: the fonts", () => {
  test("Grenze Gotisch is shipped with its licence, credited in the stylesheet and in NOTICE", () => {
    expect(existsSync(join(dir, "fonts/grenze-gotisch/GrenzeGotisch-Variable.ttf"))).toBe(true);
    expect(readFileSync(join(dir, "fonts/grenze-gotisch/OFL.txt"), "utf8")).toMatch(/SIL Open Font License, Version 1\.1/);
    expect(css.slice(0, css.indexOf("*/"))).toMatch(/Grenze Gotisch/);
    expect(notice).toMatch(/Grenze Gotisch/);
    expect(notice).toMatch(/kit\/web\/src\/fonts\/grenze-gotisch\//);
  });

  // page-font-shipped spec: the sans is Inter served from the site's own files, so every machine has the same layout.
  test("the page sans is the shipped Inter, then Inter, then the system fonts; names use Grenze Gotisch at 600", () => {
    expect(token(light, "font-sans")).toMatch(/^"Tickertape Sans", Inter, system-ui/);
    expect(css).toMatch(/font-family:\s*"Tickertape Sans";\s*src:\s*url\("\.\/fonts\/inter\/InterVariable\.woff2"\) format\("woff2"\)/);
    expect(existsSync(join(dir, "fonts/inter/InterVariable.woff2"))).toBe(true);
    expect(readFileSync(join(dir, "fonts/inter/OFL.txt"), "utf8")).toMatch(/SIL Open Font License, Version 1\.1/);
    expect(css.slice(0, css.indexOf("*/"))).toMatch(/Inter/);
    expect(notice).toMatch(/kit\/web\/src\/fonts\/inter\//);
    expect(block(".tt-name {")).toMatch(/font-weight:\s*600/);
    expect(token(light, "font-name")).toMatch(/^"Tickertape Grenze"/);
  });

  test("no frame class uses a condensed or serif face, or small capitals, or upper case", () => {
    const frame = css.slice(css.indexOf("The machine frame (round 6"));
    expect(frame).not.toMatch(/Condensed|Bebas|Impact|IM Fell|Georgia|font-variant:\s*small-caps|text-transform:\s*uppercase/);
    expect(css).not.toMatch(/Tickertape Condensed|Tickertape Text/);
    expect(css).toMatch(/--np-font-head:\s*var\(--tt-font-sans\)/);
    expect(css).toMatch(/--np-font-text:\s*var\(--tt-font-sans\)/);
  });

  test("UnifrakturCook stays shipped for the receipts", () => {
    expect(existsSync(join(dir, "fonts/unifraktur-cook/UnifrakturCook-Bold.ttf"))).toBe(true);
  });
});

describe("Property 6: no request to another host", () => {
  test("no import, no address, every url() a local font", () => {
    expect(css).not.toMatch(/@import/);
    expect(css).not.toMatch(/https?:/);
    for (const match of css.matchAll(/url\(([^)]*)\)/g)) expect(match[1]).toMatch(/^"\.\/fonts\/[a-z-]+\/[A-Za-z0-9-]+\.(ttf|woff2)"$/);
  });
});

describe("Property 12 (source half): motion sits in the no-preference block", () => {
  test("every transition and animation of the frame comes after the no-preference opener", () => {
    const open = css.indexOf("@media (prefers-reduced-motion: no-preference)");
    expect(open).toBeGreaterThan(-1);
    expect(css.slice(0, open)).not.toMatch(/\b(transition|animation)(-name)?\s*:/);
    expect(css.slice(open)).toMatch(/\.tt-button[\s\S]*80ms/);
    expect(css.slice(open)).toMatch(/\.tt-nav__link[\s\S]*150ms/);
  });
});
