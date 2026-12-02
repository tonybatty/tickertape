import type { ShownStory } from "../story.js";

// The fixed words of the receipt. Every piece has a limit on its text, and these forms stay inside it.

/** A comma every three digits, with no Intl, so the text is the same on every machine. */
export function formatWords(n: number): string {
  const digits = String(Math.max(0, Math.floor(Number.isFinite(n) ? n : 0)));
  let out = "";
  for (let i = 0; i < digits.length; i += 1) {
    if (i > 0 && (digits.length - i) % 3 === 0) out += ",";
    out += digits[i];
  }
  return out;
}

export const bylineOf = (story: ShownStory): string => `by ${story.author}`;
export const translatorLine = (story: ShownStory): string | null => (story.translator === null ? null : `Translated by ${story.translator}`);
export const taglineOf = (story: ShownStory): string => `A ${story.shelf} minute story`;
export const creditOf = (story: ShownStory): string => `${story.editionYear} edition. Public domain.`;

export function kindOf(story: ShownStory): string {
  return story.mark === "ghost" ? "Ghost story" : story.mark === "dark" ? "Dark tale" : "Story";
}

export function stubOf(story: ShownStory): { title: string; code: string; note: string } {
  return { title: "Story ticket", code: `${formatWords(story.words)} words`, note: `${kindOf(story)}, ${story.shelf} min` };
}
