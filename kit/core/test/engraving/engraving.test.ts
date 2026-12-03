import { decode } from "fast-png";
import { describe, expect, it } from "vitest";
import {
  OMEN_KINDS,
  PROFILE_58MM,
  PROFILE_80MM,
  engraveBat,
  engraveCloud,
  engraveCockcrow,
  engraveCoffinBox,
  engraveFog,
  engraveGraveyard,
  engraveLettering,
  engraveMoon,
  engraveNightSky,
  engraveOmens,
  engraveOrnament,
  engraveRain,
  engraveShape,
  engraveSun,
  engraveSunrise,
  engraveSunset,
  fitLettering,
  getDot,
  inkReport,
  layout,
  pictureOf,
  render,
  CURRENT_VERSION,
  type Bitmap,
  type Box,
  type ReceiptDocument,
} from "../../src/index.js";
import { findInkBand } from "../components/inkBand.js";

// Plate widths the story pictures use: 94 and 92 percent of the print head of each paper.
const WIDTHS = [
  { name: "80 mm", width: 544, device: PROFILE_80MM },
  { name: "58 mm", width: 352, device: PROFILE_58MM },
] as const;

type Maker = (box: Box) => Bitmap;
const MAKERS: Record<string, Maker> = {
  fog: engraveFog,
  rain: engraveRain,
  cloud: engraveCloud,
  sun: engraveSun,
  nightSky: engraveNightSky,
  sunrise: engraveSunrise,
  sunset: engraveSunset,
  bat: engraveBat,
  moon: engraveMoon,
  cockcrow: engraveCockcrow,
  graveyard: engraveGraveyard,
  ornament: (box) => engraveOrnament({ ...box, height: 24 }),
  coffinBox: () => engraveCoffinBox({ width: 24, height: 40 }),
  coffinBoxTicked: () => engraveCoffinBox({ width: 24, height: 40 }, { checked: true }),
  shape: (box) => engraveShape(box, [[20, 10, box.width - 20, 10, box.width / 2, box.height - 10]]),
  lettering: (box) => {
    const made = engraveLettering("blackletter-heavy", "Haunt", { size: Math.min(80, Math.floor(box.width / 5)) });
    if (!made.ok) throw new Error(made.error.message);
    return made.bitmap;
  },
  ...Object.fromEntries(OMEN_KINDS.map((kind) => [`omens-${kind}`, (box: Box) => engraveOmens(box, kind)])),
};

const inkOf = (b: Bitmap): number => {
  let n = 0;
  for (let y = 0; y < b.height; y++) for (let x = 0; x < b.width; x++) n += getDot(b, x, y);
  return n;
};

describe.each(WIDTHS)("engravings at $name", ({ width, device }) => {
  describe.each(Object.entries(MAKERS))("%s", (_name, make) => {
    const box = { width, height: 120 };
    const drawn = make(box);

    // Feature: receipt-type-and-engraving, Property 8: Engravings stay inside the ink limit
    it("has ink and stays inside the ink limit", () => {
      expect(inkOf(drawn)).toBeGreaterThan(0);
      const report = inkReport(drawn);
      expect(report.withinLimit, JSON.stringify(report)).toBe(true);
      // A second, independent check of the band rule, from the component tests.
      expect(findInkBand(drawn, 160, 8, 0.85)).toBeUndefined();
    });

    // Feature: receipt-type-and-engraving, Property 9: Engravings are repeatable and exact in size
    it("gives the same dots every time", () => {
      expect(make(box).data).toEqual(drawn.data);
    });

    // Feature: receipt-type-and-engraving, Property 10: Black dots only, exactly as drawn
    it("prints as black dots only, exactly the dots drawn", () => {
      const part = pictureOf(drawn, "center");
      // The picture is a 1-bit PNG: every dot is black or white.
      const png = decode(Uint8Array.from(atob(part.image.data), (c) => c.charCodeAt(0)));
      expect(png.depth).toBe(1);
      const doc = { version: CURRENT_VERSION, parts: [part] } as unknown as ReceiptDocument;
      const laid = layout(doc, device.printer);
      if (!laid.ok) throw new Error(laid.message);
      const item = laid.page.placedItems.find((i) => i.kind === "image")!;
      const rendered = render(laid.page, device.printer);
      if (!rendered.ok) throw new Error(rendered.error.message);
      const out = rendered.bitmap;
      let wrong = 0;
      for (let y = 0; y < drawn.height; y++) {
        for (let x = 0; x < drawn.width; x++) if (getDot(out, item.x + x, y) !== getDot(drawn, x, y)) wrong++;
      }
      expect(wrong).toBe(0);
      expect(item.width).toBe(drawn.width);
    });
  });
});

describe("small sizes", () => {
  it.each([
    ["sun", engraveSun],
    ["bat", engraveBat],
    ["moon", engraveMoon],
    ["rain", engraveRain],
    ["sunset", engraveSunset],
  ] as const)("%s works in a 96 by 72 dot ear box", (_name, make) => {
    const drawn = make({ width: 96, height: 72 });
    expect([drawn.width, drawn.height]).toEqual([96, 72]);
    expect(inkOf(drawn)).toBeGreaterThan(0);
    expect(inkReport(drawn).withinLimit).toBe(true);
  });
});

describe("seed", () => {
  it("changes fog and the other scattered pictures", () => {
    expect(engraveFog({ width: 200, height: 80, seed: 2 }).data).not.toEqual(engraveFog({ width: 200, height: 80, seed: 3 }).data);
  });
});

describe("lettering", () => {
  // Feature: receipt-type-and-engraving, Property 11: Lettering is never solid
  it("is outlined and filled with lines, never solid", () => {
    const made = engraveLettering("blackletter-heavy", "The Daily Haunt", { size: 60 });
    if (!made.ok) throw new Error(made.error.message);
    expect(inkReport(made.bitmap).inkShare).toBeLessThan(0.35);
    expect(findInkBand(made.bitmap, 20, 4, 0.85)).toBeUndefined();
  });

  // Feature: receipt-type-and-engraving, Property 12: A name plate can be fitted
  it("fitLettering shrinks until the plate fits the paper and the ink limit", () => {
    for (const { width } of WIDTHS) {
      const fit = fitLettering("blackletter-heavy", "The Daily Haunt", width, { max: 120, min: 20 });
      if (!fit.ok) throw new Error(fit.error.message);
      expect(fit.bitmap.width).toBeLessThanOrEqual(width);
      expect(inkReport(fit.bitmap).withinLimit).toBe(true);
    }
  });

  it("fails plainly for a character the face does not have", () => {
    const made = engraveLettering("headline", "\u2603", { size: 40 });
    expect(made.ok).toBe(false);
  });
});

describe("ink report", () => {
  // Feature: receipt-type-and-engraving, Property 13: The limit catches a bar
  it("flags a solid bar of 20 mm and 36 percent ink", () => {
    const solid: Bitmap = { width: 200, height: 8, data: new Uint8Array(25 * 8).fill(255) };
    expect(inkReport(solid).band).toBeDefined();
    expect(inkReport(solid).withinLimit).toBe(false);
  });
});
