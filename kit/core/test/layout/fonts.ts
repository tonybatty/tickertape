import type { Font } from "../../src/layout/types.js";

const ASCII = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i));

/** A Font with printable ASCII plus the symbols the character tests need. No emoji. */
export function makeFont(extra: readonly string[] = ["£", "€", "°", "é", "è", "ü", "\u2018", "\u2019", "\u201C", "\u201D", "\u2026"]): Font {
  return { characters: new Set([...ASCII, ...extra]), cellWidth: 12, lineHeight: 24 };
}
