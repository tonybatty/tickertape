import { diffBitmaps, escposDriver, pngDriver } from "@tickertape/core";
import fc from "fast-check";
import { describe, expect, test } from "vitest";
import { GENERIC_58MM, MUNBYN_ITPP047, saveBytes, saveFileName, savePng, toEscposProfile, type Downloader } from "../src/index.js";
import { arbBitmapOfWidth } from "./arbitraries.js";

// Feature: browser-printing, Property 15: Saved files have the right names and bytes
// Validates: Requirements 9.1, 9.2, 9.3, 9.4, 9.5

interface Saved {
  name: string;
  mime: string;
  bytes: Uint8Array;
}
const recorder = (): { downloader: Downloader; saved: Saved[] } => {
  const saved: Saved[] = [];
  return { saved, downloader: { download: (name, mime, bytes) => void saved.push({ name, mime, bytes }) } };
};
const arbDate = fc.date({ min: new Date("2000-01-01T00:00:00Z"), max: new Date("2099-12-31T23:59:59Z"), noInvalidDate: true });

describe("Property 15: Saved files have the right names and bytes", () => {
  test("file names match the pattern and use the UTC date", () => {
    fc.assert(
      fc.property(arbDate, fc.constantFrom(58 as const, 80 as const), fc.constantFrom("png" as const, "escpos" as const), (date, paperMm, ext) => {
        const name = saveFileName(date, paperMm, ext);
        expect(name).toMatch(/^tickertape-\d{4}-\d{2}-\d{2}-(58|80)mm\.(png|escpos)$/);
        expect(name).toBe(`tickertape-${date.toISOString().slice(0, 10)}-${paperMm}mm.${ext}`);
      }),
      { numRuns: 100 },
    );
  });

  test("saveBytes hands over the encoded job, which decodes to the Bitmap", () => {
    fc.assert(
      fc.property(arbBitmapOfWidth(576, 60), arbDate, (bitmap, now) => {
        const profile = toEscposProfile(MUNBYN_ITPP047);
        if (!profile.ok) throw new Error("profile");
        const encoded = escposDriver.encode({ receipts: [bitmap] }, profile.profile);
        if (!encoded.ok) throw new Error("encode");
        const { downloader, saved } = recorder();
        const result = saveBytes(encoded.outputs[0]!, { downloader, profile: MUNBYN_ITPP047, now });
        expect(result.ok).toBe(true);
        expect(saved).toHaveLength(1);
        expect(saved[0]!.name).toMatch(/\.escpos$/);
        expect(saved[0]!.bytes).toEqual(encoded.outputs[0]);
        const decoded = escposDriver.decode(saved[0]!.bytes, profile.profile);
        expect(decoded.ok && diffBitmaps(decoded.receipts[0]!.bitmap, bitmap).equal).toBe(true);
      }),
      { numRuns: 100 },
    );
  });

  test("savePng hands over a PNG that decodes to the Bitmap", () => {
    const arbCase = fc
      .constantFrom(MUNBYN_ITPP047, GENERIC_58MM)
      .chain((profile) => fc.tuple(fc.constant(profile), arbBitmapOfWidth(profile.printer.printHeadWidth, 40), arbDate));
    fc.assert(
      fc.property(arbCase, ([profile, bitmap, now]) => {
        const { downloader, saved } = recorder();
        const result = savePng(bitmap, { downloader, profile, now });
        expect(result.ok).toBe(true);
        expect(saved[0]!.name).toMatch(new RegExp(`-${profile.web.paperMm}mm\\.png$`));
        expect(saved[0]!.mime).toBe("image/png");
        const normal = toEscposProfile(profile);
        if (!normal.ok) throw new Error("profile");
        const decoded = pngDriver.decode(saved[0]!.bytes, normal.profile);
        expect(decoded.ok && diffBitmaps(decoded.receipts[0]!.bitmap, bitmap).equal).toBe(true);
      }),
      { numRuns: 100 },
    );
  });

  test("a throwing Downloader gives write-failed and no throw", () => {
    const downloader: Downloader = {
      download: () => {
        throw new Error("blocked");
      },
    };
    const deps = { downloader, profile: MUNBYN_ITPP047, now: new Date(0) };
    expect(saveBytes(Uint8Array.of(1, 2, 3), deps)).toEqual({ ok: false, reason: "write-failed" });
    fc.assert(
      fc.property(arbBitmapOfWidth(576, 10), (bitmap) => {
        expect(savePng(bitmap, deps)).toEqual({ ok: false, reason: "write-failed" });
      }),
      { numRuns: 100 },
    );
  });
});
