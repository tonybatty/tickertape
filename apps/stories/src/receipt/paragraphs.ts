/** The paragraphs of a story: its text split at a blank line. Empty paragraphs are left out. */
export function paragraphsOf(text: string): string[] {
  return text.split("\n\n").filter((p) => p.trim() !== "");
}

const SENTENCE_END = /[.!?]["'\u201D\u2019]?(?= )/g;

/**
 * Cuts a first paragraph for the dropCap piece, which takes at most `limit` characters.
 * It cuts at the last sentence end within the limit, else at the last word end.
 * `cap + " " + rest` is the paragraph, so no word changes.
 */
// shortcut: the dropCap piece takes at most 600 characters, so a longer first paragraph is split after the cap block.
// A larger limit in the piece would remove the split. That is a change to the component-library spec.
export function splitFirstParagraph(paragraph: string, limit: number): { cap: string; rest: string } {
  if (paragraph.length <= limit) return { cap: paragraph, rest: "" };
  const cutAt = (end: number): { cap: string; rest: string } | null => {
    // The cut sits on a single space, so that cap + " " + rest gives the paragraph back.
    if (end <= 0 || end > limit || paragraph[end] !== " " || paragraph[end + 1] === " " || paragraph[end - 1] === " ") return null;
    return { cap: paragraph.slice(0, end), rest: paragraph.slice(end + 1) };
  };
  let best: { cap: string; rest: string } | null = null;
  for (const match of paragraph.slice(0, limit + 1).matchAll(SENTENCE_END)) {
    const found = cutAt(match.index + match[0].length);
    if (found !== null) best = found;
  }
  if (best !== null) return best;
  for (let at = limit; at > 0; at -= 1) {
    const found = cutAt(at);
    if (found !== null) return found;
  }
  return { cap: paragraph.slice(0, limit), rest: paragraph.slice(limit) };
}

/**
 * Cuts any paragraph into pieces of at most `limit` characters, at sentence ends or word ends, so that
 * `pieces.join(" ")` is the paragraph. A textLine takes at most 2,000 characters of text, and no story may be trimmed.
 */
export function chunkParagraph(paragraph: string, limit: number): string[] {
  const out: string[] = [];
  let rest = paragraph;
  while (rest !== "") {
    const { cap, rest: next } = splitFirstParagraph(rest, limit);
    out.push(cap);
    rest = next;
  }
  return out;
}
