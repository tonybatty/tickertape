import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { standardPartDefinitions } from "../src/parts/index.js";

// Feature: stub-additions, Requirement 8.4. The same checks give the same answer before and after a merge.
const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const read = (path: string) => readFileSync(join(root, path), "utf8");

const NEW_FILES = ["kit/core/src/raster/cut-marks.ts", "kit/web/src/stubs.ts"];
const PACKAGES = new Set(["@tickertape/core", "vue"]);

describe("new source files of stub-additions", () => {
  for (const path of NEW_FILES) {
    it(`${path} has no clock, no random numbers and no outside import`, () => {
      if (!existsSync(join(root, path))) return;
      const source = read(path);
      for (const banned of ["Math.random", "Date.now", "new Date", "performance.now", 'from "node:']) {
        expect(source.includes(banned), `${path} mentions ${banned}`).toBe(false);
      }
      for (const match of source.matchAll(/from "([^".][^"]*)"/g)) {
        expect(PACKAGES.has(match[1]!), `${path} imports ${match[1]}`).toBe(true);
      }
    });
  }
});

describe("what this spec must not add", () => {
  it("adds no font file", () => {
    const fonts = join(root, "kit/core/src/raster/fonts");
    expect(readdirSync(fonts).sort()).toEqual(
      ["build-tables.ts", "data", "drawn.ts", "faces.ts", "glyphs-body.ts", "glyphs-small.ts", "parse-bdf.ts"].sort(),
    );
    expect(readdirSync(join(fonts, "data")).sort()).toEqual(
      ["LICENSE-spleen", "spleen-12x24.bdf", "spleen-12x24.bdf.sha256", "spleen-8x16.bdf", "spleen-8x16.bdf.sha256"].sort(),
    );
  });

  it("adds no part", () => {
    expect(standardPartDefinitions.map((definition) => definition.name).sort()).toEqual(
      ["bar", "blankLine", "cut", "group", "image", "list", "listItem", "qrCode", "table", "textLine"].sort(),
    );
  });
});
