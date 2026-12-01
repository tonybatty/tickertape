import type { StyledRun } from "../types.js";
import type { Font, LayoutNote, PathSegment, ShapedChar } from "./types.js";

/** The one-cell stand-in for a character the Font has no Glyph for. */
export const PLACEHOLDER = "?";

const INVISIBLE = new Set(["\u00AD", "\u200B", "\u200C", "\u200D", "\u2060", "\uFEFF"]);
const LINE_BREAKS = new Set(["\n", "\r", "\u0085", "\u2028", "\u2029"]);

export function isInvisibleCharacter(codePoint: string): boolean {
  return INVISIBLE.has(codePoint);
}

export function isLineBreakCharacter(codePoint: string): boolean {
  return LINE_BREAKS.has(codePoint);
}

/** A character that survived cleaning, with where it sat in the source text. */
export interface ResolvedChar extends ShapedChar {
  /** Code-point index in the source text, counting Invisible_Characters. */
  sourceIndex: number;
}

export interface BreakMarker {
  break: true;
}

export type ResolvedItem = ResolvedChar | BreakMarker;

export function isBreakMarker(item: ResolvedItem): item is BreakMarker {
  return "break" in item;
}

/**
 * Flattens Styled_Runs into one sequence. Invisible_Characters are dropped first,
 * Line_Break_Characters become break markers (a CR LF pair is one), and a character
 * the Font lacks becomes a one-cell placeholder with one `unsupported-character` note.
 */
export function resolveChars(
  runs: readonly StyledRun[],
  font: Font,
  path: readonly PathSegment[],
): { items: ResolvedItem[]; notes: LayoutNote[] } {
  const items: ResolvedItem[] = [];
  const notes: LayoutNote[] = [];
  let sourceIndex = 0;
  let previousWasCarriageReturn = false;

  for (const run of runs) {
    for (const codePoint of Array.from(run.text)) {
      const index = sourceIndex++;
      if (isInvisibleCharacter(codePoint)) continue;

      if (isLineBreakCharacter(codePoint)) {
        // The LF of a CR LF pair belongs to the break the CR already made.
        const secondOfPair = codePoint === "\n" && previousWasCarriageReturn;
        previousWasCarriageReturn = codePoint === "\r";
        if (!secondOfPair) items.push({ break: true });
        continue;
      }
      previousWasCarriageReturn = false;

      if (font.characters.has(codePoint)) {
        items.push({ codePoint, bold: run.bold, isPlaceholder: false, sourceIndex: index });
      } else {
        items.push({ codePoint: PLACEHOLDER, bold: run.bold, isPlaceholder: true, sourceIndex: index });
        notes.push({ kind: "unsupported-character", path, character: codePoint, position: index });
      }
    }
  }
  return { items, notes };
}

const NUMERIC_WORD = /^[\d\p{Sc}+\-\u2212.,'%\u00A0\u202F]+$/u;
const NUMERIC_WHOLE = /^[\d\p{Sc}+\-\u2212.,'%\u00A0\u202F ]+$/u;

/**
 * The Numeric_Value test: digits, sign, decimal and grouping separators, currency
 * symbols and percent signs, plus spaces when `whole` is true (a whole cell or
 * Styled_Text). At least one digit is required. Judge it after Invisible_Characters
 * are gone, so pass cleaned text.
 */
export function isNumericValue(text: string, whole: boolean): boolean {
  if (!/\d/.test(text)) return false;
  return (whole ? NUMERIC_WHOLE : NUMERIC_WORD).test(text);
}
