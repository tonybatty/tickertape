import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, test } from "vitest";

// Feature: font-loading, properties 1 to 5.

const root = fileURLToPath(new URL("../../../", import.meta.url));
const src = join(root, "kit/web/src");
const css = readFileSync(join(src, "newspaper.css"), "utf8");
const faces = [...css.matchAll(/@font-face\s*\{([^}]*)\}/g)].map((m) => m[1]!);
const prop = (face: string, name: string): string | undefined => new RegExp(`${name}:\\s*([^;]+);`).exec(face)?.[1]?.trim();
const family = (face: string): string => prop(face, "font-family")!.replace(/"/g, "");
const webFaces = faces.filter((f) => /url\(/.test(f));
const fallbackFaces = faces.filter((f) => !/url\(/.test(f));
// page-font-shipped spec: the page sans is Inter, shipped as WOFF2 only and set to block, so every machine lays the
// page out in the same face. Its upstream release has no static .ttf, and the receipts do not draw with it.
const SANS = "Tickertape Sans";
const isSans = (face: string): boolean => family(face) === SANS;

describe("Property 1: the fonts are WOFF2", () => {
  test("every web font url is a local .woff2 with format woff2, a wOF2 header and an OFL.txt beside it", () => {
    expect(webFaces).toHaveLength(3);
    for (const face of webFaces) {
      const url = /url\("([^"]+)"\)\s*format\("woff2"\)/.exec(face)?.[1];
      expect(url, "woff2 url").toMatch(/^\.\/fonts\/[a-z-]+\/[A-Za-z0-9-]+\.woff2$/);
      const file = join(src, url!);
      expect(existsSync(file), url).toBe(true);
      expect(readFileSync(file).subarray(0, 4).toString("latin1")).toBe("wOF2");
      expect(readFileSync(join(dirname(file), "OFL.txt"), "utf8")).toMatch(/SIL Open Font License, Version 1\.1/);
    }
    expect(css).not.toMatch(/url\([^)]*\.ttf/);
  });

  test("the .ttf files stay for the receipt outlines, and every .woff2 has its .ttf", () => {
    for (const folder of readdirSync(join(src, "fonts"))) {
      if (folder === "inter") continue;
      for (const file of readdirSync(join(src, "fonts", folder)).filter((f) => f.endsWith(".woff2"))) {
        expect(existsSync(join(src, "fonts", folder, file.replace(/\.woff2$/, ".ttf"))), file).toBe(true);
      }
    }
  });
});

describe("Property 2: the display value", () => {
  test("every web font uses optional, except the page sans, which uses block; no face uses swap, auto or fallback", () => {
    for (const face of webFaces) expect(prop(face, "font-display"), family(face)).toBe(isSans(face) ? "block" : "optional");
    expect(webFaces.filter(isSans)).toHaveLength(1);
    expect(css).not.toMatch(/font-display:\s*(swap|auto|fallback)/);
  });
});

describe("Property 3: the preload", () => {
  test("each head preloads the Grenze font and the page sans before anything that loads the stylesheet, and nothing else", () => {
    for (const [file, up] of [["site/index.html", "../"], ["apps/stories/index.html", "../../"], ["apps/brief/index.html", "../../"]] as const) {
      const html = readFileSync(join(root, file), "utf8");
      const head = html.slice(0, html.indexOf("</head>"));
      const links = [...head.matchAll(/<link rel="preload"[^>]*>/g)].map((m) => m[0]);
      expect(links, file).toHaveLength(2);
      expect(links[0]).toContain(`href="${up}kit/web/src/fonts/grenze-gotisch/GrenzeGotisch-Variable.woff2"`);
      expect(links[1]).toContain(`href="${up}kit/web/src/fonts/inter/InterVariable.woff2"`);
      for (const link of links) expect(link).toMatch(/as="font" type="font\/woff2" crossorigin/);
      expect(existsSync(join(root, dirname(file), up, "kit/web/src/fonts/inter/InterVariable.woff2"))).toBe(true);
      expect(existsSync(join(root, dirname(file), up, "kit/web/src/fonts/grenze-gotisch/GrenzeGotisch-Variable.woff2"))).toBe(true);
      expect(head).not.toMatch(/rel="stylesheet"/);
    }
  });
});

/** hhea ascender, descender, line gap and head unitsPerEm of a TrueType file. */
function metrics(file: string): { asc: number; desc: number; gap: number; upm: number } {
  const b = readFileSync(file);
  const tables = new Map<string, number>();
  for (let i = 0; i < b.readUInt16BE(4); i++) tables.set(b.toString("latin1", 12 + i * 16, 16 + i * 16), b.readUInt32BE(20 + i * 16));
  const hhea = tables.get("hhea")!;
  return { asc: b.readInt16BE(hhea + 4), desc: b.readInt16BE(hhea + 6), gap: b.readInt16BE(hhea + 8), upm: b.readUInt16BE(tables.get("head")! + 18) };
}

describe("Property 4: the fallback matches", () => {
  const pairs = [
    { web: "Tickertape Grenze", file: "fonts/grenze-gotisch/GrenzeGotisch-Variable.ttf" },
    { web: "Tickertape Blackletter", file: "fonts/unifraktur-cook/UnifrakturCook-Bold.ttf" },
  ];
  for (const { web, file } of pairs) {
    test(`${web} has a fallback whose overrides are the font's own metrics over size-adjust`, () => {
      const face = fallbackFaces.find((f) => family(f) === `${web} Fallback`);
      expect(face, "fallback face").toBeDefined();
      expect(prop(face!, "src")).toMatch(/^local\(/);
      const adjust = parseFloat(prop(face!, "size-adjust")!) / 100;
      expect(adjust).toBeGreaterThan(0.7);
      expect(adjust).toBeLessThan(1.1);
      const m = metrics(join(src, file));
      expect(Math.abs(parseFloat(prop(face!, "ascent-override")!) / 100 - m.asc / m.upm / adjust)).toBeLessThan(0.01 * (m.asc / m.upm / adjust));
      expect(Math.abs(parseFloat(prop(face!, "descent-override")!) / 100 - Math.abs(m.desc) / m.upm / adjust)).toBeLessThan(0.01 * (Math.abs(m.desc) / m.upm / adjust));
      expect(parseFloat(prop(face!, "line-gap-override")!)).toBeCloseTo((m.gap / m.upm / adjust) * 100, 0);
    });
  }

  test("the font stacks list the fallback right after the web font", () => {
    expect(css).toMatch(/--tt-font-name:\s*"Tickertape Grenze", "Tickertape Grenze Fallback"/);
    expect(css).toMatch(/--np-font-plate:\s*"Tickertape Grenze", "Tickertape Grenze Fallback"/);
  });
});

describe("Property 5: receipts use no web font", () => {
  test("no source in kit/core/src or kit/web/src draws text with fillText or builds a FontFace", () => {
    const walk = (dir: string): string[] =>
      readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : /\.(ts|vue)$/.test(e.name) && !e.name.endsWith("outlines.generated.ts") ? [join(dir, e.name)] : []));
    for (const file of [...walk(join(root, "kit/core/src")), ...walk(src)]) {
      expect(readFileSync(file, "utf8"), file).not.toMatch(/\.fillText\(|new FontFace\(|document\.fonts\.add/);
    }
  });

  test("the receipt glyphs are compiled-in outlines", () => {
    expect(readFileSync(join(root, "kit/core/src/raster/type/typeface.ts"), "utf8")).toContain('from "./outlines.generated.js"');
  });
});
