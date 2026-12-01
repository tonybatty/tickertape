import { expect, test } from "vitest";
import { layout } from "../../src/layout/layout.js";
import type { ReceiptDocument } from "../../src/types.js";
import { pageOf, profileOf } from "./layout.helpers.js";

const run = (text: string, bold = false) => [{ text, bold }];

const small = { version: 1, parts: [{ name: "textLine", text: run("Hello") }] } as unknown as ReceiptDocument;

test.each([384, 512, 576])("a small receipt on %i dots has an empty report and one text item", (width) => {
  const page = pageOf(small, profileOf(width));
  expect(page.layoutReport).toEqual([]);
  expect(page.placedItems).toEqual([{ kind: "text", x: 0, y: 0, width: 60, height: 24, bold: false, text: "Hello" }]);
  expect(page.totalLengthMm).toBe(24 / 8 + 5);
  expect(page.plainText).toBe("Hello".padEnd(Math.floor(width / 12)));
});

test("an unknown Part name gives a failure that names the Path", () => {
  const bad = { version: 1, parts: [{ name: "textLine", text: run("a") }, { name: "bogus" }] } as unknown as ReceiptDocument;
  expect(layout(bad, profileOf(384))).toEqual({ ok: false, field: "parts.1", message: 'Unknown Part name "bogus" at parts.1.' });
});

test("a golden receipt with every kind of Part", () => {
  const document = {
    version: 1,
    parts: [
      { name: "textLine", text: run("Shop", true) },
      { name: "bar", value: 3 },
      { name: "bar", value: 6 },
      { name: "list", markerStyle: "numbered", items: [{ name: "listItem", text: run("tea") }, { name: "listItem", text: run("cake") }] },
      { name: "table", columns: [{}, {}], rows: [[run("Tea"), run("2.50")], [run("Cake"), run("4.00")]] },
      { name: "image", image: { data: "AAAA", width: 96, height: 48, byteSize: 3 } },
      { name: "qrCode", data: "hello" },
      { name: "cut" },
    ],
  } as unknown as ReceiptDocument;
  const page = pageOf(document, profileOf(384));
  expect(page.layoutReport).toEqual([]);
  expect(page.plainText.split("\n").map((line) => line.trimEnd())).toMatchInlineSnapshot(`
    [
      "Shop",
      "",
      "",
      "1. tea",
      "2. cake",
      "Tea                         2.50",
      "Cake                        4.00",
      "",
      "",
      "",
    ]
  `);
  expect(page.partSpans.map((s) => s.path.join("."))).toMatchInlineSnapshot(`
    [
      "parts.0",
      "parts.1",
      "parts.2",
      "parts.3",
      "parts.3.items.0",
      "parts.3.items.1",
      "parts.4",
      "parts.5",
      "parts.6",
      "parts.7",
    ]
  `);
  expect(page.totalLengthMm).toMatchInlineSnapshot(`46.5`);
  expect(page.placedItems.map((i) => `${i.kind}@${i.x},${i.y} ${i.width}x${i.height}`)).toMatchInlineSnapshot(`
    [
      "text@0,0 48x24",
      "bar@0,24 192x24",
      "bar@0,48 384x24",
      "text@0,72 24x24",
      "text@36,72 36x24",
      "text@0,96 24x24",
      "text@36,96 48x24",
      "text@0,120 336x24",
      "text@336,120 48x24",
      "text@0,144 336x24",
      "text@336,144 48x24",
      "image@0,168 96x48",
      "qr@0,216 116x116",
      "cut@0,332 384x40",
    ]
  `);
});
