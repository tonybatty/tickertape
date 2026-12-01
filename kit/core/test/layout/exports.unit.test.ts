import { expect, test } from "vitest";
import * as core from "../../src/index.js";
import type { Font, LayoutNote, LayoutOptions, LayoutResult, Page, PartSpan, PlacedItem, PrinterProfile } from "../../src/index.js";

test("the package entry point exports layout and validateProfile next to the receipt-document API", () => {
  expect(typeof core.layout).toBe("function");
  expect(typeof core.validateProfile).toBe("function");
  expect(typeof core.validate).toBe("function");
  expect(typeof core.builder).toBe("object");
});

test("the layout types are importable from the entry point", () => {
  const font: Font = { characters: new Set(["a"]), cellWidth: 12, lineHeight: 24 };
  const profile: PrinterProfile = { paperWidth: 384, dotsPerMm: 8, cutterMm: 5, bandLimit: 256, printHeadWidth: 384, font };
  const options: LayoutOptions = {};
  const result: LayoutResult = core.layout({ version: "1", parts: [{ name: "blankLine" }] }, profile, options);
  expect(result.ok).toBe(true);
  if (!result.ok) return;
  const page: Page = result.page;
  const span: PartSpan | undefined = page.partSpans[0];
  const item: PlacedItem | undefined = page.placedItems[0];
  const note: LayoutNote | undefined = page.layoutReport[0];
  expect([span?.rowCount, item, note]).toEqual([1, undefined, undefined]);
});
