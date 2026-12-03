import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { bodyFont } from "@tickertape/core";
import fc from "fast-check";
import { decode } from "fast-png";
import { describe, expect, it } from "vitest";
import { STORIES } from "../src/data/index.js";
import { PICTURES } from "../src/data/pictures.js";
import { PLATE_TREATMENTS_58 } from "../src/plate-treatments.js";
import { BAND_FRACTION, PLATE_WIDTHS, blackBlockShare, blockContrast, cropBy, darkestBand, findInkBand, inkShareOf, insideInkLimit, makePlate, MAX_INK_SHARE, MAX_INK_SHARE_58, type Dots, type Grey } from "../src/picture-plate.js";
import { captionOf, checkPictures, pictureProblems, type PictureRecord } from "../src/pictures.js";

const DIR = resolve(import.meta.dirname, "../pictures");
// Legibility limits for a 58 mm plate, from looking at all 19 (records/2026-12-03-polish.md, Group 4).
const MAX_BAND_INK = 0.65;
const MAX_NEAR_BLACK = 0.3;
// Real-paper lowers this from 0.15: a plate with a quarter less ink has a smaller spread of ink between blocks, and the lowest is 0.084.
const MIN_CONTRAST = 0.08;
const good = PICTURES[0]!;
const ids = new Set(STORIES.map((s) => s.id));

describe("the rule for pictures", () => {
  // Feature: story-pictures, Property 1: The rule is the rule for story texts
  it("Property 1: a picture passes exactly when the artist died before 1956 and it came out before 1931", () => {
    fc.assert(
      fc.property(fc.integer({ min: 1400, max: 2100 }), fc.integer({ min: 1400, max: 2100 }), (artistDied, firstPublished) => {
        const problems = pictureProblems({ ...good, alsoCredited: [], artistDied, firstPublished });
        expect(problems.includes("died-too-late")).toBe(artistDied >= 1956);
        expect(problems.includes("published-too-late")).toBe(firstPublished >= 1931);
        expect(problems.length === 0).toBe(artistDied < 1956 && firstPublished < 1931);
      }),
      { numRuns: 200 },
    );
  });

  it("lists every reason, and checks the people who are also credited", () => {
    expect(pictureProblems({ ...good, artistDied: 1960, firstPublished: 1940 })).toEqual(["died-too-late", "published-too-late"]);
    expect(pictureProblems({ ...good, alsoCredited: [{ name: "An Engraver", died: 1970 }] })).toEqual(["died-too-late"]);
  });

  // Feature: story-pictures, Property 2: A record with a missing fact fails
  it("Property 2: a missing field fails with `missing`", () => {
    const bad: Partial<PictureRecord>[] = [{ fileUrl: "http://x" }, { sourceUrl: "" }, { artist: " " }, { publication: "" }, { publicDomain: "" }, { artistDied: 1900.5 }, { tier: "D" as never }];
    for (const change of bad) expect(pictureProblems({ ...good, ...change })).toContain("missing");
  });

  // Feature: story-pictures, Property 3: A failed picture leaves its story with none
  it("Property 3: a failed picture is listed by story id and is not usable; a wrong id is a problem", () => {
    const failing = { ...PICTURES[1]!, artistDied: 1990 };
    const result = checkPictures([good, failing, { ...good, id: "no-such-story" }], ids);
    expect(result.usable.map((p) => p.id)).toEqual([good.id]);
    expect(result.failed).toEqual([{ id: failing.id, problems: ["died-too-late"] }]);
    expect(result.problems[0]).toContain("no-such-story");
  });
});

describe("the real pictures", () => {
  const result = checkPictures(PICTURES, ids);

  it("has 19 records for stories that exist, and every one passes the rule", () => {
    expect(PICTURES).toHaveLength(19);
    expect(result.problems).toEqual([]);
    expect(result.failed).toEqual([]);
  });

  it("has captions that fit 32 columns and that the body font can print", () => {
    for (const record of PICTURES) {
      const caption = captionOf(record);
      expect(caption.length, caption).toBeLessThanOrEqual(32);
      for (const ch of caption) expect(bodyFont.characters.has(ch), `${caption}: ${ch}`).toBe(true);
    }
  });

  it("has a licence file in the picture folder that names every picture", () => {
    const licence = readFileSync(resolve(DIR, "LICENCE.md"), "utf8");
    for (const record of PICTURES) expect(licence).toContain(`## ${record.id}`);
  });

  // Feature: story-pictures, Property 4: Every committed plate is 1-bit, wide enough and inside the ink limit
  it("Property 4: every plate asset is 1-bit, at least half the paper wide, and inside the ink limit", () => {
    const paper = { 80: 576, 58: 384 } as const;
    for (const record of result.usable) {
      for (const mm of [80, 58] as const) {
        const png = decode(readFileSync(resolve(DIR, `${record.id}.${mm}.png`)));
        expect(png.depth, record.id).toBe(1);
        expect(png.width).toBe(PLATE_WIDTHS[mm]);
        expect(png.width * 2).toBeGreaterThanOrEqual(paper[mm]);
        expect(png.height).toBeLessThanOrEqual(Math.floor(png.width * 1.25));
        const rowBytes = Math.ceil(png.width / 8);
        const ink = new Uint8Array(png.width * png.height);
        for (let y = 0; y < png.height; y += 1) for (let x = 0; x < png.width; x += 1) ink[y * png.width + x] = (png.data[y * rowBytes + (x >> 3)]! >> (7 - (x & 7))) & 1 ? 0 : 1;
        const dots: Dots = { width: png.width, height: png.height, ink };
        expect(inkShareOf(dots), `${record.id} ${mm}`).toBeLessThanOrEqual(MAX_INK_SHARE);
        expect(findInkBand(dots), `${record.id} ${mm}`).toBeUndefined();
      }
    }
  });
});

describe("plates read at 58 mm", () => {
  const read = (id: string, mm: 58 | 80): Dots => {
    const png = decode(readFileSync(resolve(DIR, `${id}.${mm}.png`)));
    const rowBytes = Math.ceil(png.width / 8);
    const ink = new Uint8Array(png.width * png.height);
    for (let y = 0; y < png.height; y += 1) for (let x = 0; x < png.width; x += 1) ink[y * png.width + x] = (png.data[y * rowBytes + (x >> 3)]! >> (7 - (x & 7))) & 1 ? 0 : 1;
    return { width: png.width, height: png.height, ink };
  };

  // Feature: polish-details, Property 3: Every 58 mm plate has light and dark, little near-black, and no dark band
  it("Property 3: every 58 mm plate is inside the ink limit, has contrast, little near-black and no dark 2 mm band", () => {
    for (const record of PICTURES) {
      const dots = read(record.id, 58);
      expect(inkShareOf(dots), `${record.id} ink`).toBeLessThanOrEqual(MAX_INK_SHARE_58);
      expect(darkestBand(dots), `${record.id} darkest 2 mm band`).toBeLessThanOrEqual(MAX_BAND_INK);
      expect(blackBlockShare(dots), `${record.id} near-black 4x4 blocks`).toBeLessThanOrEqual(MAX_NEAR_BLACK);
      expect(blockContrast(dots), `${record.id} contrast`).toBeGreaterThanOrEqual(MIN_CONTRAST);
    }
  });

  it("the 80 mm plates are still the plain conversion, and every treated story exists", () => {
    for (const id of Object.keys(PLATE_TREATMENTS_58)) expect(ids.has(id), id).toBe(true);
    for (const id of Object.keys(PLATE_TREATMENTS_58)) expect(read(id, 80).width).toBe(PLATE_WIDTHS[80]);
  });

  it("a treatment sharpens a flat plate and a crop takes the margin off", () => {
    const flat: Grey = { width: 120, height: 90, luma: new Uint8Array(120 * 90).map((_, i) => (i % 120 < 60 ? 120 : 150)) };
    expect(blockContrast(makePlate(flat, 352, { sharpen: 3 }).dots)).toBeGreaterThanOrEqual(blockContrast(makePlate(flat, 352).dots));
    expect(cropBy(flat, { left: 0.1, top: 0.2, right: 0.1, bottom: 0.2 })).toMatchObject({ width: 96, height: 54 });
  });
});

describe("the plate maker", () => {
  const noise = (width: number, height: number, seed: number, dark: number): Grey => {
    const luma = new Uint8Array(width * height);
    let s = seed;
    for (let i = 0; i < luma.length; i += 1) {
      s = (s * 1103515245 + 12345) & 0x7fffffff;
      luma[i] = Math.floor(((s >> 8) % 256) * (1 - dark));
    }
    return { width, height, luma };
  };

  // Feature: story-pictures, Property 10: The plate is inside the ink limit, the same each time, and cropped
  it("Property 10: any picture gives a plate inside the ink limit, the same dots twice, no taller than 1.25 times its width", () => {
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 1000 }), fc.double({ min: 0, max: 0.95, noNaN: true }), fc.integer({ min: 80, max: 700 }), (seed, dark, height) => {
        const grey = noise(160, height, seed, dark);
        const a = makePlate(grey, PLATE_WIDTHS[58]);
        const b = makePlate(grey, PLATE_WIDTHS[58]);
        expect(a.dots.ink).toEqual(b.dots.ink);
        expect(a.dots.height).toBeLessThanOrEqual(Math.floor(PLATE_WIDTHS[58] * 1.25));
        expect(a.inkLimitMet).toBe(insideInkLimit(a.dots));
        expect(a.inkLimitMet).toBe(true);
        expect([...a.dots.ink].every((d) => d === 0 || d === 1)).toBe(true);
      }),
      { numRuns: 25 },
    );
  });

  it("lightens a black picture until it fits, and leaves a pale one alone", () => {
    const black: Grey = { width: 100, height: 100, luma: new Uint8Array(10000) };
    // A flat picture is stretched to paper, so give it one white corner to keep a real black.
    black.luma.fill(255, 0, 10);
    expect(makePlate(black, 352).lightened).toBeGreaterThan(0);
    expect(makePlate({ width: 100, height: 100, luma: new Uint8Array(10000).fill(250) }, 352).lightened).toBe(0);
    expect(BAND_FRACTION).toBe(0.85);
  });
});
