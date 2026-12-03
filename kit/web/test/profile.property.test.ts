import fc from "fast-check";
import { validateDeviceProfile } from "@tickertape/core";
import { describe, expect, test } from "vitest";
import { GENERIC_58MM, MUNBYN_ITPP047, PRESS_FEED_DOTS_PER_SECOND, withPrintWidth } from "../src/index.js";

// Feature: browser-printing, Property 23: Every profile validates at every width
// Validates: Requirements 4.1, 4.2, 4.3, 4.4, 4.5

const profiles = [MUNBYN_ITPP047, GENERIC_58MM];
const widths = [384, 512, 576] as const;

describe("Property 23: Every profile validates at every width", () => {
  for (const base of profiles) {
    for (const width of widths) {
      test(`${base.name} at ${width} dots sets both widths and validates without its web block`, () => {
        const before = structuredClone({ ...base, printer: { ...base.printer, font: undefined } });
        const sized = withPrintWidth(base, width);
        expect(sized.ok).toBe(true);
        if (!sized.ok) return;
        expect(sized.profile.printer.paperWidth).toBe(width);
        expect(sized.profile.printer.printHeadWidth).toBe(width);
        const { web, ...device } = sized.profile;
        expect(web).toEqual(base.web);
        expect(validateDeviceProfile(device).ok).toBe(true);
        // The original is left alone.
        expect(structuredClone({ ...base, printer: { ...base.printer, font: undefined } })).toEqual(before);
      });
    }
  }

  test("any other width fails and names printWidth", () => {
    const other = fc.oneof(
      fc.integer({ min: -1000, max: 2000 }).filter((n) => !(widths as readonly number[]).includes(n)),
      fc.double({ noNaN: false }).filter((n) => !(widths as readonly number[]).includes(n)),
    );
    fc.assert(
      fc.property(fc.constantFrom(...profiles), other, (base, dots) => {
        const result = withPrintWidth(base, dots);
        expect(result.ok).toBe(false);
        if (!result.ok) expect(result.error.field).toBe("printWidth");
      }),
      { numRuns: 100 },
    );
  });

  test("munbyn-itpp047 is an 80 mm ESC/POS raster USB printer with a full cutter at 576 dots", () => {
    const p = MUNBYN_ITPP047;
    expect(p.name).toBe("munbyn-itpp047");
    expect(p.driver).toBe("escpos-raster");
    expect(p.transport).toBe("usb");
    expect(p.cutter).toBe("full");
    expect(p.web.paperMm).toBe(80);
    expect(p.printer.paperWidth).toBe(576);
    expect(p.printer.printHeadWidth).toBe(576);
    expect(p.web.chunkBytes).toBe(4096);
    expect(p.web.feedDotsPerSecond).toBe(PRESS_FEED_DOTS_PER_SECOND);
  });

  test("generic-58mm has the same driver, transport and cutter, 58 mm paper and the same speed", () => {
    const p = GENERIC_58MM;
    expect(p.name).toBe("generic-58mm");
    expect(p.driver).toBe("escpos-raster");
    expect(p.transport).toBe("usb");
    expect(p.cutter).toBe("full");
    expect(p.web.paperMm).toBe(58);
    expect(p.printer.paperWidth).toBe(384);
    expect(p.web.chunkBytes).toBe(4096);
    expect(p.web.feedDotsPerSecond).toBe(PRESS_FEED_DOTS_PER_SECOND);
  });
});
