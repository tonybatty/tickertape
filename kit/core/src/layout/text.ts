import type { StyledRun } from "../types.js";
import { isBreakMarker, isNumericValue, resolveChars } from "./chars.js";
import type { ResolvedChar } from "./chars.js";
import { overflowCut } from "./truncate.js";
import type { Font, LayoutNote, PathSegment, ShapedChar, ShapedLine } from "./types.js";

const PUNCTUATION = new Set([".", ",", ";", ":", "!", "?", "-", "/", ")", "]", "}"]);

function toShaped(chars: readonly ResolvedChar[]): ShapedChar[] {
  return chars.map(({ codePoint, bold, isPlaceholder }) => ({ codePoint, bold, isPlaceholder }));
}

function textOf(chars: readonly ShapedChar[]): string {
  return chars.map((c) => c.codePoint).join("");
}

function isNumericChars(chars: readonly ShapedChar[], whole: boolean): boolean {
  return !chars.some((c) => c.isPlaceholder) && isNumericValue(textOf(chars), whole);
}

/** End (exclusive) of the word that starts at `start`. */
function wordEnd(chars: readonly ShapedChar[], start: number): number {
  let end = start;
  while (end < chars.length && chars[end]!.codePoint !== " ") end++;
  return end;
}

function wrapSegment(
  chars: readonly ShapedChar[],
  columns: number,
  path: readonly PathSegment[],
  lines: ShapedLine[],
  notes: LayoutNote[],
): void {
  if (chars.length === 0) {
    lines.push({ chars: [], truncated: false });
    return;
  }
  let pos = 0;
  while (pos < chars.length) {
    if (chars.length - pos <= columns) {
      lines.push({ chars: chars.slice(pos), truncated: false });
      return;
    }
    // Last space inside the window that still leaves a non-empty line.
    let space = -1;
    for (let i = pos + columns; i > pos; i--) {
      if (chars[i]!.codePoint === " ") {
        space = i;
        break;
      }
    }
    if (space !== -1) {
      lines.push({ chars: chars.slice(pos, space), truncated: false });
      pos = space + 1;
      continue;
    }

    // One word is longer than a line.
    const end = wordEnd(chars, pos);
    const word = chars.slice(pos, end);
    if (isNumericChars(word, false)) {
      const result = overflowCut(word, columns, path);
      lines.push(result.line);
      notes.push(...result.notes);
      pos = end + 1;
      continue;
    }
    let breakAt = -1;
    for (let i = pos + columns - 1; i >= pos; i--) {
      if (PUNCTUATION.has(chars[i]!.codePoint)) {
        breakAt = i + 1;
        break;
      }
    }
    if (breakAt === -1) breakAt = pos + columns;
    lines.push({ chars: chars.slice(pos, breakAt), truncated: false });
    pos = breakAt;
  }
}

/**
 * Shapes styled text into lines of at most `columns` cells. Invisible_Characters
 * vanish first, break characters start a new line, a missing Glyph becomes a
 * placeholder, and a Numeric_Value is never split: if it is too wide it gets the
 * Overflow_Cut and a `truncated` note with `truncation: "overflow"`.
 * `isNumeric` lets a caller mark the whole text as a number.
 */
export function shapeText(
  runs: readonly StyledRun[],
  columns: number,
  font: Font,
  isNumeric: boolean,
  path: readonly PathSegment[] = [],
): { lines: readonly ShapedLine[]; notes: readonly LayoutNote[] } {
  const { items, notes } = resolveChars(runs, font, path);
  const width = Math.max(1, columns);

  const segments: ResolvedChar[][] = [[]];
  let hadBreak = false;
  for (const item of items) {
    if (isBreakMarker(item)) {
      hadBreak = true;
      segments.push([]);
    } else {
      segments[segments.length - 1]!.push(item);
    }
  }
  // A break at the very end adds no empty line.
  if (hadBreak && segments[segments.length - 1]!.length === 0) segments.pop();

  const lines: ShapedLine[] = [];
  if (!hadBreak) {
    const whole = toShaped(segments[0]!);
    if (whole.length > 0 && (isNumeric ? !whole.some((c) => c.isPlaceholder) : isNumericChars(whole, true))) {
      if (whole.length <= width) {
        lines.push({ chars: whole, truncated: false });
      } else {
        const result = overflowCut(whole, width, path);
        lines.push(result.line);
        notes.push(...result.notes);
      }
      return { lines, notes };
    }
  }
  for (const segment of segments) wrapSegment(toShaped(segment), width, path, lines, notes);
  return { lines, notes };
}
