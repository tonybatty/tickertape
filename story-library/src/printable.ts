/**
 * The characters of a text that a font cannot draw, as sorted unique code points such as "U+00E9".
 * The line break is allowed. The text is only read, never changed.
 */
export function unprintableCharacters(text: string, characters: ReadonlySet<string>): string[] {
  const found = new Set<number>();
  for (const ch of text) {
    if (ch === "\n" || characters.has(ch)) continue;
    found.add(ch.codePointAt(0) as number);
  }
  return [...found]
    .sort((a, b) => a - b)
    .map((cp) => `U+${cp.toString(16).toUpperCase().padStart(4, "0")}`);
}
