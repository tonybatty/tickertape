import { describe, expect, it } from "vitest";
import { dropCap } from "../../src/components/dropCap.js";
import { expand } from "../../src/expand.js";
import { layout } from "../../src/layout/layout.js";
import { standardRegistry } from "../../src/parts/index.js";
import type { ReceiptDocument } from "../../src/types.js";
import { CURRENT_VERSION } from "../../src/version.js";
import { profileFor, type TestWidth } from "./describeComponent.js";
import { everydaySkinData, halloweenSkinData, pageOf, rowsOf, textItems } from "./helpers.js";

const WIDTHS: readonly TestWidth[] = [384, 512, 576];
const SKINS = [everydaySkinData, halloweenSkinData];

describe("dropCap sets the rest of the first word right after the cap letter (Requirement 17.2)", () => {
  for (const width of WIDTHS) {
    for (const skin of SKINS) {
      it(`reads "Once upon a time at ${width} dots in the ${skin.id} skin`, () => {
        const page = pageOf(dropCap, { text: '"Once upon a time' }, width, skin);
        expect(rowsOf(page)[0]!.trimEnd().toLowerCase()).toBe('"once upon a time');
        const items = textItems(page);
        const cap = items.find((item) => item.bold === true);
        const rest = items.find((item) => (item.text ?? "").toLowerCase().startsWith("n"));
        expect(cap).toBeDefined();
        expect(rest).toBeDefined();
        expect(rest!.x).toBe(cap!.x + cap!.width);
      });
    }
  }

  it("keeps wrapped lines under the first line of the rest", () => {
    const rows = rowsOf(pageOf(dropCap, { text: "Once upon a time there was a lantern that nobody ever wanted to put out at all" }));
    expect(rows.length).toBeGreaterThan(1);
    for (const row of rows.slice(1)) expect(row.slice(0, 1)).toBe(" ");
  });

  // A story that opens with a quotation mark: the first column holds the mark and the cap, so the
  // wrapped lines start two cells in, under the first letter after the cap.
  it("hangs wrapped lines two cells in when the text opens with a quotation mark", () => {
    const rows = rowsOf(pageOf(dropCap, { text: '"The lantern was lit long before anyone came to the shop, said the old man, and it burned on' }));
    expect(rows[0]!.startsWith('"The lantern')).toBe(true);
    expect(rows.length).toBeGreaterThan(1);
    for (const row of rows.slice(1)) {
      expect(row.slice(0, 2)).toBe("  ");
      expect(row.charAt(2)).not.toBe(" ");
    }
  });
});

describe("table gap option", () => {
  const profile = profileFor(384);
  const tableDoc = (extra: Record<string, unknown>): ReceiptDocument =>
    ({
      version: CURRENT_VERSION,
      parts: [{ name: "table", columns: [{ minWidth: 2 }, { minWidth: 1 }], rows: [[[{ text: "ab", bold: false }], [{ text: "cd", bold: false }]]], ...extra }],
    }) as unknown as ReceiptDocument;
  const plain = (doc: ReceiptDocument): string => {
    const laid = layout(doc, profile);
    if (!laid.ok) throw new Error(laid.message);
    return laid.page.plainText;
  };

  it("lays out a table with no gap exactly as a table with gap 1", () => {
    expect(plain(tableDoc({}))).toBe(plain(tableDoc({ gap: 1 })));
    expect(plain(tableDoc({})).split("\n")[0]!.startsWith("ab cd")).toBe(true);
  });

  it("puts the columns edge to edge with gap 0", () => {
    expect(plain(tableDoc({ gap: 0 })).split("\n")[0]!.startsWith("abcd")).toBe(true);
  });

  it("widens the gap with gap 3", () => {
    expect(plain(tableDoc({ gap: 3 })).split("\n")[0]!.startsWith("ab   cd")).toBe(true);
  });

  it("refuses a gap that is not an integer from 0 to 4", () => {
    for (const gap of [-1, 5, 1.5, "1"]) {
      const result = expand(tableDoc({ gap }), [], standardRegistry);
      const laid = result.ok ? layout(result.document as unknown as ReceiptDocument, profile) : result;
      expect(laid.ok, String(gap)).toBe(false);
      // The refusal is about the gap option, not some other failure: the same table with a good
      // gap is accepted (the test below), and the error names the option.
      expect(JSON.stringify(laid), String(gap)).toMatch(/gap/);
    }
  });

  it("accepts every integer gap from 0 to 4", () => {
    for (const gap of [0, 1, 2, 3, 4]) {
      const result = expand(tableDoc({ gap }), [], standardRegistry);
      const laid = result.ok ? layout(result.document as unknown as ReceiptDocument, profile) : result;
      expect(laid.ok, String(gap)).toBe(true);
    }
  });
});
