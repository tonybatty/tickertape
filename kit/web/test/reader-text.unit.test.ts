import { PROFILE_80MM, layout, type ReceiptDocument } from "@tickertape/core";
import { describe, expect, test } from "vitest";
import { SCREEN_TEXT, readerLines } from "../src/index.js";

describe("readerLines", () => {
  test("splits plainText on newlines, one line per row", () => {
    expect(readerLines("one\ntwo\n\nfour", SCREEN_TEXT)).toEqual(["one", "two", "", "four"]);
  });

  test("an empty text gives the receiptNoText line", () => {
    expect(readerLines("", SCREEN_TEXT)).toEqual([SCREEN_TEXT.receiptNoText]);
  });

  test("a real layout gives its plainText lines unchanged", () => {
    const document = {
      version: 1,
      parts: [
        { name: "textLine", text: [{ text: "CORNER CAFE", bold: true }] },
        { name: "textLine", text: [{ text: "12 High Street", bold: false }] },
      ],
    } as unknown as ReceiptDocument;
    const laid = layout(document, PROFILE_80MM.printer);
    if (!laid.ok) throw new Error(laid.message);
    expect(laid.page.plainText).toContain("CORNER CAFE");
    expect(readerLines(laid.page.plainText, SCREEN_TEXT)).toEqual(laid.page.plainText.split("\n"));
  });
});
