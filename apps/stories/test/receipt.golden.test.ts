import { layout, render, type PrinterProfile } from "@tickertape/core";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { checkGolden } from "../../../kit/core/test/raster/golden.helpers.js";
import { buildReceipt } from "../src/receipt/index.js";
import { setSupplement } from "../src/receipt/supplement.js";
import { ticketText } from "../src/receipt/ticket.js";
import { P384, P576 } from "./helpers/profiles.js";
import { makeStory } from "./helpers/stories.js";

// Validates: Requirements 6.1, 2.6, 6.2, 6.9, 6.10. `UPDATE_GOLDEN=1` is used once, to write the two images.
const GOLDEN = join(dirname(fileURLToPath(import.meta.url)), "golden");

export const FIXED = makeStory({
  id: "fixed",
  title: "The Lantern in the Shop",
  author: "Ada Example",
  translator: "Tom Translator",
  shelf: 5,
  mark: "ghost",
  status: "awaiting-review",
  editionYear: 1887,
  words: 1042,
  text: [
    "\u0022The lantern was lit long before anyone came to the shop,\u0022 said the old man, \u0022and it burned until the morning.\u0022 Nobody asked who had lit it. The street was quiet and the shutters were closed.",
    "On the second night the boy came back. He stood at the window and counted the panes, and the lantern shook as if a hand had touched it.",
    "By the third night the shop was empty, and the lantern burned on.",
  ].join("\n\n"),
});

function bitmapFor(printer: PrinterProfile) {
  const built = buildReceipt(FIXED, printer);
  if (!built.ok) throw new Error(built.message);
  const laid = layout(built.document, printer);
  if (!laid.ok) throw new Error(laid.message);
  const drawn = render(laid.page, printer);
  if (!drawn.ok) throw new Error(drawn.error.message);
  return { bitmap: drawn.bitmap, page: laid.page };
}

describe("the receipt of a fixed story", () => {
  it("matches the golden image at 58 mm", () => {
    const result = checkGolden("story-58mm", bitmapFor(P384).bitmap, GOLDEN);
    expect(result.ok, result.ok ? "" : result.message).toBe(true);
  });
  it("matches the golden image at 80 mm", () => {
    const result = checkGolden("story-80mm", bitmapFor(P576).bitmap, GOLDEN);
    expect(result.ok, result.ok ? "" : result.message).toBe(true);
  });
  it("holds its fixed words in order", () => {
    const text = bitmapFor(P576).page.plainText.replace(/\s+/g, " ");
    let at = 0;
    for (const needle of ["1887 edition. Public domain."]) {
      const found = text.indexOf(needle, at);
      expect(found, `${needle} is missing or out of order`).toBeGreaterThanOrEqual(at);
      at = found;
    }
    // The ticket is a picture (spec ticket-and-site-finish), so its words are read from ticketText.
    expect(ticketText(FIXED)).toEqual(["Story ticket", "1,042 words", "Ghost story, 5 min"]);
    // The head and the story are set as dots (spec story-supplement), so their words are read from the text field of the set pages.
    const set = setSupplement(FIXED, { width: 576, columns: 72 }).text.join(" ").replace(/\s+/g, " ");
    let from = 0;
    for (const needle of ["Tickertape", "The Lantern in the Shop", "by Ada Example", "Translated by Tom Translator", "Awaiting review", "A 5 minute read"]) {
      const found = set.indexOf(needle, from);
      expect(found, `${needle} is missing or out of order`).toBeGreaterThanOrEqual(from);
      from = found;
    }
    expect(setSupplement(FIXED, { width: 384, columns: 32 }).lines.join(" ")).toContain("lantern shook as if a hand had touched it");
  });
});
