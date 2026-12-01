import type { Marker } from "./types.js";

export type Extracted = { ok: true; lines: string[] } | { ok: false; message: string };

function matchingLines(lines: readonly string[], marker: Marker): number[] {
  const found: number[] = [];
  lines.forEach((line, index) => {
    if (line === marker.line) found.push(index);
  });
  return found;
}

/**
 * Returns the lines strictly between the `occurrence`-th line that equals the start marker and the
 * `occurrence`-th line that equals the end marker. Lines match exactly: no trimming, no case change.
 * Line endings are normalised and a leading byte order mark is dropped first.
 */
export function extractLines(file: string, start: Marker, end: Marker): Extracted {
  const clean = file.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  const lines = clean.split("\n");
  const startAt = matchingLines(lines, start)[start.occurrence - 1];
  if (startAt === undefined) {
    return {
      ok: false,
      message: `The start marker "${start.line}" (match ${start.occurrence}) was not found. Check the marker in picks.ts against the file.`,
    };
  }
  const endAt = matchingLines(lines, end)[end.occurrence - 1];
  if (endAt === undefined) {
    return {
      ok: false,
      message: `The end marker "${end.line}" (match ${end.occurrence}) was not found. Check the marker in picks.ts against the file.`,
    };
  }
  if (endAt <= startAt) {
    return {
      ok: false,
      message: `The end marker "${end.line}" is not after the start marker "${start.line}". Check the markers in picks.ts against the file.`,
    };
  }
  return { ok: true, lines: lines.slice(startAt + 1, endAt) };
}

function withoutIllustrations(lines: readonly string[]): string[] {
  const kept: string[] = [];
  let depth = 0;
  let inBlock = false;
  for (const line of lines) {
    if (!inBlock && line.trimStart().startsWith("[Illustration")) {
      inBlock = true;
      depth = 0;
    }
    if (inBlock) {
      for (const ch of line) {
        if (ch === "[") depth += 1;
        else if (ch === "]") depth -= 1;
      }
      if (depth <= 0) inBlock = false;
      continue;
    }
    kept.push(line);
  }
  return kept;
}

const isBlank = (line: string): boolean => line.trim() === "";

/**
 * Turns the lines of a story into its Text: illustration blocks go, blank lines at the ends go, and each
 * paragraph is joined onto one line. No letter, digit, mark of punctuation or word changes.
 */
export function makeText(lines: readonly string[]): string {
  const kept = withoutIllustrations(lines);
  const paragraphs: string[] = [];
  let current: string[] = [];
  const flush = (): void => {
    if (current.length === 0) return;
    let joined = "";
    current.forEach((line, index) => {
      if (index > 0) {
        const previous = current[index - 1] ?? "";
        const glue = /(\u2014|--)$/.test(previous) || /^(\u2014|--)/.test(line) ? "" : " ";
        joined += glue;
      }
      joined += line;
    });
    paragraphs.push(joined);
    current = [];
  };
  for (const raw of kept) {
    if (isBlank(raw)) flush();
    else current.push(raw.trim());
  }
  flush();
  return paragraphs.join("\n\n");
}
