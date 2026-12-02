import type { Page } from "@tickertape/core";

// The Reading_Text rule of the component-library spec: the text items in reading order (y, then x), joined, with
// spaces, breaks and invisible characters removed and ASCII letters set to lower case.
const INVISIBLE = new Set(["\u00AD", "\u200B", "\u200C", "\u200D", "\u2060", "\uFEFF", "\u0085", "\u2028", "\u2029"]);
const isGap = (c: string): boolean => /\s/u.test(c) || INVISIBLE.has(c);

export const cleanText = (text: string): string =>
  Array.from(text)
    .filter((c) => !isGap(c))
    .map((c) => (c >= "A" && c <= "Z" ? c.toLowerCase() : c))
    .join("");

export function readingText(page: Page): string {
  return page.placedItems
    .filter((item) => item.kind === "text")
    .map((item, index) => ({ item, index }))
    .sort((a, b) => a.item.y - b.item.y || a.item.x - b.item.x || a.index - b.index)
    .map(({ item }) => cleanText(item.text ?? ""))
    .join("");
}

export const wordsOf = (text: string): string[] => text.split(/\s+/).filter((w) => w !== "");
