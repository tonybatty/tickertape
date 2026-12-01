import fc from "fast-check";
import { expect, test } from "vitest";
import { createContext, layoutParts, rootMetrics } from "../../src/layout/parts.js";
import { validateProfile } from "../../src/layout/profile.js";
import type { Part } from "../../src/types.js";
import { printerProfileArbitrary } from "./arbitraries.js";

// Feature: receipt-layout, Property 15: Nested list indent

test("Property 15: Nested list indent", () => {
  fc.assert(
    fc.property(
      printerProfileArbitrary,
      fc.integer({ min: 1, max: 12 }),
      fc.constantFrom("bullet", "numbered"),
      (rawProfile, count, markerStyle) => {
        const checked = validateProfile(rawProfile);
        if (!checked.ok) throw new Error(checked.message);
        const profile = checked.profile;
        const cell = profile.font.cellWidth;
        const run = (text: string) => [{ text }];
        const nested = { name: "list", items: [{ name: "listItem", text: run("inner") }], markerStyle: "bullet" };
        const items = Array.from({ length: count }, (_, i) => ({
          name: "listItem",
          text: run("outer"),
          ...(i === count - 1 ? { children: [nested] } : {}),
        }));
        const outer = { name: "list", items, markerStyle };
        const result = layoutParts([outer as unknown as Part], "parts", rootMetrics(profile), createContext(profile));

        // On very narrow paper the marker or the nested list is cut; that is Requirement 6.7, not this property.
        if (result.notes.length > 0) return;

        const parentMarkerWidth = (markerStyle === "numbered" ? `${count}.`.length : 1) * cell;
        const span = result.spans.find((s) => s.path.join("/") === `parts/0/items/${count - 1}`)!;
        const innerSpan = result.spans.find((s) => s.path.join("/") === `parts/0/items/${count - 1}/children/0/items/0`)!;
        const textX = parentMarkerWidth + cell; // the outer list has no indent; one cell of gap follows its markers
        const innerMarker = result.rows[innerSpan.firstRow]!.items[0]!;
        expect(span.rowCount).toBeGreaterThan(innerSpan.rowCount);
        // The nested list's base x is the parent text x plus the parent marker width plus one cell.
        // Its own marker is one character wide and right-aligned to its text x.
        const base = textX + parentMarkerWidth + cell;
        expect(innerMarker.text).toBe("-");
        expect(innerMarker.x).toBe(base);
      },
    ),
    { numRuns: 100 },
  );
});
