import fc from "fast-check";
import { expect, test } from "vitest";
import { printerProfileArbitrary } from "./arbitraries.js";
import { imagePart, layOne, normalize } from "./media.helpers.js";

// Feature: receipt-layout, Property 23: Image sizing respects fill, physical size and the available width

const imageSpec = fc.record({
  width: fc.integer({ min: 1, max: 1200 }),
  height: fc.integer({ min: 1, max: 1200 }),
  fill: fc.option(fc.boolean(), { nil: undefined }),
  widthMm: fc.option(fc.integer({ min: 1, max: 200 }), { nil: undefined }),
});

const optionsOf = ({ fill, widthMm }: { fill?: boolean | undefined; widthMm?: number | undefined }) => ({
  ...(fill === undefined ? {} : { fill }),
  ...(widthMm === undefined ? {} : { widthMm }),
});

test("Property 23: Image sizing respects fill, physical size and the available width", () => {
  fc.assert(
    fc.property(imageSpec, printerProfileArbitrary, (spec, raw) => {
      const profile = normalize(raw);
      const available = profile.contentWidth;
      const result = layOne(imagePart(spec.width, spec.height, optionsOf(spec)), profile);
      const widths = new Set(result.rows.flatMap((r) => r.items.map((i) => i.width)));
      expect(widths.size).toBe(1);
      const [placed] = [...widths] as [number];
      expect(placed).toBeLessThanOrEqual(available);

      const scaledNote = result.notes.some((n) => n.kind === "image-scaled");
      let wanted: number;
      if (spec.fill === true) wanted = available; // fill wins over widthMm
      else if (spec.widthMm !== undefined) wanted = Math.max(1, Math.round(spec.widthMm * profile.dotsPerMm));
      else wanted = spec.width;
      expect(placed).toBe(Math.min(wanted, available));
      expect(scaledNote).toBe(wanted > available);
    }),
    { numRuns: 200 },
  );
});

test("Property 23: an image that fits two paper widths has the same physical width on both", () => {
  fc.assert(
    fc.property(fc.integer({ min: 1, max: 40 }), fc.integer({ min: 1, max: 400 }), (widthMm, height) => {
      const dotsPerMm = 8;
      const profiles = [384, 576].map((paperWidth) =>
        normalize({
          paperWidth,
          dotsPerMm,
          cutterMm: 5,
          bandLimit: 256,
          printHeadWidth: paperWidth,
          font: { characters: new Set(["a"]), cellWidth: 12, lineHeight: 24 },
        }),
      );
      const widths = profiles.map((p) => {
        const result = layOne(imagePart(100, height, { widthMm }), p);
        expect(result.notes.some((n) => n.kind === "image-scaled")).toBe(false);
        return result.rows[0]!.items[0]!.width / dotsPerMm;
      });
      expect(widths[0]).toBe(widths[1]);
    }),
    { numRuns: 100 },
  );
});
