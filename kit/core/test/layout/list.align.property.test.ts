import fc from "fast-check";
import { expect, test } from "vitest";
import { createContext, layoutParts, rootMetrics } from "../../src/layout/parts.js";
import { validateProfile } from "../../src/layout/profile.js";
import type { Part } from "../../src/types.js";
import { listArbitrary, printerProfileArbitrary } from "./arbitraries.js";

// Feature: receipt-layout, Property 14: List alignment is uniform across all items

test("Property 14: List alignment is uniform across all items", () => {
  fc.assert(
    fc.property(listArbitrary, printerProfileArbitrary, (rawList, rawProfile) => {
      const list = rawList as unknown as Record<string, unknown>;
      const checked = validateProfile(rawProfile);
      if (!checked.ok) throw new Error(checked.message);
      const profile = checked.profile;
      const cell = profile.font.cellWidth;
      const result = layoutParts([rawList as unknown as Part], "parts", rootMetrics(profile), createContext(profile));

      // A marker cut to fit very narrow paper is Requirement 6.7, covered by the unit tests.
      if (result.notes.some((n) => n["truncation"] === "marker")) return;
      // So is paper with room for only a marker and one text cell: the gap goes first there (unit test).
      const widest = (list["markerStyle"] === "numbered" ? `${(list["items"] as unknown[]).length}.`.length : 1) * cell;
      const indentUsed = Math.min(((list["indent"] as number | undefined) ?? 0) * cell, profile.contentWidth - cell);
      if (profile.contentWidth - indentUsed < widest + 2 * cell) return;

      const items = list["items"] as unknown[];
      const itemSpans = result.spans.filter((s) => s.path.length === 4 && s.path[2] === "items");
      expect(itemSpans).toHaveLength(items.length);

      const numbered = list["markerStyle"] === "numbered";
      const widestChars = numbered ? `${items.length}.`.length : 1;
      const textXs = new Set<number>();
      const markerRights = new Set<number>();
      itemSpans.forEach((span, i) => {
        const first = result.rows[span.firstRow]!;
        const marker = first.items[0]!;
        const expected = numbered ? `${i + 1}.` : "-";
        expect(marker.text).toBe(expected);
        expect(marker.kind).toBe("text");
        markerRights.add(marker.x + marker.width);
        const textItems = first.items.slice(1);
        if (textItems.length > 0) textXs.add(textItems[0]!.x);
        // Hanging indent: every continuation line starts at the text x.
        for (let r = span.firstRow + 1; r < span.firstRow + span.rowCount; r++) {
          const row = result.rows[r]!;
          if (row.items.length > 0) textXs.add(row.items[0]!.x);
        }
      });
      expect(markerRights.size).toBeLessThanOrEqual(1);
      expect(textXs.size).toBeLessThanOrEqual(1);
      if (markerRights.size === 1 && textXs.size === 1) {
        // One cell of gap sits between the right edge of the markers and the text x.
        expect([...markerRights][0]! + cell).toBe([...textXs][0]);
        const indentDots = Math.min(((list["indent"] as number | undefined) ?? 0) * cell, profile.contentWidth - cell);
        expect([...textXs][0]! - indentDots).toBe(widestChars * cell + cell);
      }
    }),
    { numRuns: 100 },
  );
});
