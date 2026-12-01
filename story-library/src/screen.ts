export interface Hit {
  /** The list entry that matched. */
  term: string;
  /** Counts from 1 over the lines of the text split on "\n". */
  line: number;
  /** The word as it stands in the text, with curly apostrophes read as straight ones. */
  word: string;
}

const straighten = (s: string): string => s.replace(/[\u2019\u2018]/g, "'");

/**
 * Finds whole words that equal a list entry, ignoring case. Spaces, punctuation, `_`, `-` and the dashes
 * all end a word. A term inside a longer word is no hit. The text is only read, never changed.
 */
export function screenText(text: string, terms: readonly string[]): Hit[] {
  const wanted = new Map<string, string>();
  for (const term of terms) wanted.set(straighten(term).toLowerCase(), term);
  const hits: Hit[] = [];
  text.split("\n").forEach((rawLine, index) => {
    for (const piece of straighten(rawLine).split(/[^\p{L}\p{N}']+/u)) {
      const word = piece.replace(/^'+|'+$/g, "");
      if (word === "") continue;
      const term = wanted.get(word.toLowerCase());
      if (term !== undefined) hits.push({ term, line: index + 1, word });
    }
  });
  return hits;
}
