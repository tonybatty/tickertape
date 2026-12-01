import fc from "fast-check";
import { expect, test } from "vitest";
import { layout } from "../../src/layout/layout.js";
import type { ReceiptDocument } from "../../src/types.js";
import { CURRENT_VERSION } from "../../src/version.js";
import { profileOf } from "./layout.helpers.js";

type Style = "full" | "partial" | "tear";
const text = { name: "textLine", text: [{ text: "hi", bold: false }] };

/** A cut of a style, wrapped at random in groups, list items and Variants. */
const wrapped = (style: Style): fc.Arbitrary<{ part: Record<string, unknown>; keys: (string | number)[] }> =>
  fc.array(fc.constantFrom("group", "list", "variant"), { maxLength: 3 }).map((wraps) => {
    let part: Record<string, unknown> = { name: "cut", style };
    let keys: (string | number)[] = [];
    for (const wrap of wraps) {
      if (wrap === "group") {
        part = { name: "group", children: [text, part] };
        keys = ["children", 1, ...keys];
      } else if (wrap === "list") {
        part = { name: "list", items: [{ name: "listItem", text: text.text, children: [part] }] };
        keys = ["items", 0, "children", 0, ...keys];
      } else {
        part = { name: "group", children: [text], variants: [{ name: "group", children: [part] }] };
        keys = ["variants", 0, "children", 0, ...keys];
      }
    }
    return { part, keys };
  });

const documentArbitrary = fc
  .array(fc.constantFrom<Style>("full", "partial", "tear").chain(wrapped), { minLength: 1, maxLength: 6 })
  .map((entries) => ({ entries, document: { version: CURRENT_VERSION, parts: entries.map((e) => e.part) } as unknown as ReceiptDocument }));

const hasPartial = (value: unknown): boolean =>
  JSON.stringify(value).includes('"style":"partial"');

// Feature: stub-additions, Property 5: A partial cut is refused unless the profile allows it
test("Property 5: A partial cut is refused unless the profile allows it", () => {
  fc.assert(
    fc.property(documentArbitrary, fc.constantFrom(undefined, false), ({ entries, document }, flag) => {
      const extra = flag === undefined ? {} : { partialCut: flag };
      const refused = layout(document, profileOf(384, extra));
      const first = entries.findIndex((entry) => hasPartial(entry.part));
      if (first < 0) {
        expect(refused.ok).toBe(true);
        return;
      }
      expect(refused.ok).toBe(false);
      if (refused.ok) return;
      expect("page" in refused).toBe(false);
      expect(refused.field).toBe(["parts", first, ...entries[first]!.keys, "style"].join("."));

      const allowed = layout(document, profileOf(384, { partialCut: true }));
      expect(allowed.ok).toBe(true);
    }),
    { numRuns: 200 },
  );
});

test("Property 5: each allowed partial cut is one Cut_Row with cutStyle partial", () => {
  fc.assert(
    fc.property(fc.integer({ min: 1, max: 5 }), (count) => {
      const document = { version: CURRENT_VERSION, parts: Array.from({ length: count }, () => ({ name: "cut", style: "partial" })) } as unknown as ReceiptDocument;
      const result = layout(document, profileOf(384, { partialCut: true }));
      if (!result.ok) throw new Error(result.message);
      const cuts = result.page.placedItems.filter((item) => item.kind === "cut");
      expect(cuts).toHaveLength(count);
      for (const item of cuts) expect(item).toMatchObject({ cutStyle: "partial", height: 40 });
    }),
    { numRuns: 100 },
  );
});
