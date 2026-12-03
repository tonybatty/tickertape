/**
 * The text of a story as it should print. The stored text keeps what the source book had (underscores round
 * italic words, footnote numbers in brackets, double dashes, two spaces after a full stop). A receipt shows none
 * of those. This never changes the stored text, so a Review stays valid: it works on a copy.
 *
 * Only marks go. No word, no letter and no mark of ordinary punctuation changes, and the paragraph breaks stay.
 */
export function cleanForPrint(text: string): string {
  // A pass can leave a mark that another pass would take (a dash after a comma, once two dashes join), so repeat until it settles.
  let current = text;
  for (;;) {
    const next = tidy(current);
    if (next === current) return next;
    current = next;
  }
}

function tidy(text: string): string {
  return (
    text
      // Italic words: _word_ and the stray underscore left behind.
      .replace(/_/g, "")
      // Footnote numbers and note marks, such as [1], [*] and [\u2020].
      .replace(/\[(?:\d+|[*\u2020\u2021\u00A7])\]/g, "")
      // A double dash is one dash. A dash after a comma, semicolon or colon is only the old book's habit.
      .replace(/--+/g, "\u2014")
      .replace(/\u2014{2,}/g, "\u2014")
      .replace(/([,;:])[ \t]*\u2014[ \t]*/g, "$1 ")
      // Runs of spaces and tabs become one space. Then no line starts or ends with a space.
      .replace(/[ \t]{2,}/g, " ")
      .split("\n")
      .map((line) => line.trim())
      .join("\n")
  );
}
