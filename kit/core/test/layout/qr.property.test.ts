import fc from "fast-check";
import { expect, test } from "vitest";
import { printerProfileArbitrary, qrCodeArbitrary } from "./arbitraries.js";
import { layOne, normalize } from "./media.helpers.js";
import { QR_CAPACITY_L, QR_UNFIT_TEXT } from "../../src/layout/qr.js";

// Feature: receipt-layout, Property 36: QR codes are sized in whole modules and stay on the paper

test("Property 36: QR codes are sized in whole modules and stay on the paper", () => {
  fc.assert(
    fc.property(qrCodeArbitrary, printerProfileArbitrary, (part, raw) => {
      const profile = normalize(raw);
      const data = (part as { data: string }).data;
      const indent = (part as { indent?: number }).indent ?? 0;
      const result = layOne(part, profile);
      const bytes = new TextEncoder().encode(data).length;
      const version = QR_CAPACITY_L.findIndex((c) => c >= bytes) + 1; // 0 when none holds the data
      const items = result.rows.flatMap((r) => r.items);
      const qrItems = items.filter((i) => i.kind === "qr");
      const indentDots = Math.min(
        indent * profile.font.cellWidth,
        Math.max(0, profile.contentWidth - profile.font.cellWidth),
      );
      const available = profile.contentWidth - indentDots;
      const modules = 17 + 4 * version;
      const moduleDots = version === 0 ? 0 : Math.min(profile.qrModuleDots, Math.floor(available / (modules + 8)));

      if (moduleDots < 1) {
        expect(qrItems).toHaveLength(0);
        expect(result.notes.some((n) => n.kind === "qr-unfit")).toBe(true);
        expect(result.rows.length).toBeGreaterThan(0);
        // Every character on the Row comes from the message, and it is cut to the columns.
        const text = items.map((i) => i.text ?? "").join("");
        expect(text.length).toBeGreaterThan(0);
        for (const ch of text) expect(QR_UNFIT_TEXT + "\u2026" + ".").toContain(ch);
        return;
      }
      const side = (modules + 8) * moduleDots;
      let next = 0;
      for (const item of qrItems) {
        expect(item).toMatchObject({ data, modules, moduleDots, width: side });
        expect(item.height).toBeLessThanOrEqual(profile.bandLimit);
        expect(item.offsetY).toBe(next);
        next += item.height;
        expect(item.x).toBeGreaterThanOrEqual(0);
        expect(item.x + item.width).toBeLessThanOrEqual(profile.contentWidth);
      }
      expect(next).toBe(side); // the bands cover a square
      expect(moduleDots).toBeLessThanOrEqual(profile.qrModuleDots);
      expect(result.notes.some((n) => n.kind === "qr-scaled")).toBe(moduleDots < profile.qrModuleDots);
      expect(result.notes.some((n) => n.kind === "qr-unfit")).toBe(false);
    }),
    { numRuns: 200 },
  );
});
