/**
 * A run of at least 30 characters of the story's text that holds only ASCII letters and single spaces, so that JSON
 * and bundler escaping cannot change it. Null when the text has no such run.
 */
export function needleOf(text: string): string | null {
  for (const match of text.matchAll(/[A-Za-z]+(?: [A-Za-z]+)*/g)) {
    if (match[0].length >= 30) return match[0].slice(0, 60);
  }
  return null;
}
