// Lays out one sample receipt for 58 mm and 80 mm paper and prints each as plain text.
// Run from the repo root: pnpm sample:layout
import { layout } from "../src/layout/layout.js";
import type { Font, Page, PrinterProfile } from "../src/layout/types.js";
import { CURRENT_VERSION } from "../src/version.js";
import type { ReceiptDocument, StyledText } from "../src/types.js";

const ASCII = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i));
const font: Font = { characters: new Set(ASCII), cellWidth: 12, lineHeight: 24 };

// 384 dots is 58 mm paper and 576 dots is 80 mm paper, at 8 dots per mm.
const papers: { label: string; paperWidth: number }[] = [
  { label: "58mm", paperWidth: 384 },
  { label: "80mm", paperWidth: 576 },
];

const plain = (text: string): StyledText => [{ text, bold: false }];
const bold = (text: string): StyledText => [{ text, bold: true }];

const document: ReceiptDocument = {
  version: CURRENT_VERSION,
  parts: [
    { name: "textLine", text: bold("CORNER CAFE") },
    { name: "blankLine" },
    {
      name: "textLine",
      text: plain(
        "Thank you for visiting us today. This paragraph is one long line of text, so it must wrap to fit the paper.",
      ),
    },
    { name: "blankLine" },
    {
      name: "list",
      markerStyle: "bullet",
      items: [
        { name: "listItem", text: plain("Flat white") },
        { name: "listItem", text: plain("Almond croissant") },
        { name: "listItem", text: plain("Sparkling water") },
      ],
    },
    { name: "blankLine" },
    {
      name: "table",
      columns: [{ priority: 90, minWidth: 8 }, { priority: 50, minWidth: 3 }, { priority: 80, minWidth: 5 }],
      headerRows: [[bold("Item"), bold("Qty"), bold("Price")]],
      rows: [
        [plain("Flat white"), plain("2"), plain("6.40")],
        [plain("Almond croissant"), plain("1"), plain("3.80")],
        [plain("Sparkling water"), plain("1"), plain("2.20")],
      ],
      footerRows: [[bold("Total"), plain("-"), bold("12.40")]],
    },
    { name: "blankLine" },
    { name: "textLine", text: plain("Busy-ness today:") },
    { name: "bar", value: 75 },
    { name: "bar", value: 40 },
  ],
} as unknown as ReceiptDocument;

/** Plain_Text leaves a bar row blank, so draw each bar with "#" in its own row. */
function render(page: Page, lineHeight: number, offset: number, columns: number): string {
  const lines = page.plainText.split("\n");
  for (const item of page.placedItems) {
    if (item.kind !== "bar") continue;
    const row = Math.round(item.y / lineHeight);
    const cells = Array.from({ length: columns }, () => " ");
    const start = Math.round((item.x - offset) / font.cellWidth);
    const count = Math.max(item.width > 0 ? 1 : 0, Math.round(item.width / font.cellWidth));
    for (let i = 0; i < count; i += 1) cells[start + i] = "#";
    lines[row] = `${cells.join("")}`;
  }
  return lines.join("\n");
}

for (const { label, paperWidth } of papers) {
  const profile: PrinterProfile = {
    paperWidth,
    dotsPerMm: 8,
    cutterMm: 5,
    bandLimit: 256,
    printHeadWidth: paperWidth,
    font,
  };
  const result = layout(document, profile);
  if (!result.ok) {
    throw new Error(`${label}: ${result.field}: ${result.message}`);
  }
  const { page } = result;
  const columns = Math.floor(paperWidth / font.cellWidth);
  const edge = `+${"-".repeat(columns)}+`;
  console.log(`\n${label} paper: ${columns} columns, ${page.totalLengthMm.toFixed(1)} mm long, ${page.layoutReport.length} notes`);
  console.log(edge);
  for (const line of render(page, font.lineHeight, 0, columns).split("\n")) console.log(`|${line}|`);
  console.log(edge);
}
