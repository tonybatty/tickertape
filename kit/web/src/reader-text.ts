import type { ScreenText } from "./text.js";

// The text copy for screen readers (browser-printing, Requirement 8): one line per row of the Page.

/** The lines of `plainText`, or the `receiptNoText` line when the receipt has no text. */
export function readerLines(plainText: string, text: Pick<ScreenText, "receiptNoText">): string[] {
  if (plainText.trim() === "") return [text.receiptNoText];
  return plainText.split("\n");
}
