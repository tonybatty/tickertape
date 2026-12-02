import type { Story } from "../stories.js";
import { dayNumber } from "./date.js";
import type { DateKey } from "./types.js";

// The day's one-minute story, chosen by the date and printed whole.

export function pickStory(date: DateKey, stories: readonly Story[], opts: { ghostOnly: boolean }): Story | null {
  const list = stories
    .filter((s) => s.shelf === 1 && (!opts.ghostOnly || s.mark === "ghost"))
    .slice()
    .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  if (list.length === 0) return null;
  const n = dayNumber(date) % list.length;
  return list[(n + list.length) % list.length]!;
}

export function storyLines(story: Story): { head: string[]; paragraphs: string[]; credit: string } {
  const head = [story.title, `by ${story.author}`, ...(story.translator !== null ? [`translated by ${story.translator}`] : [])];
  const paragraphs = story.text
    .split(/\n\s*\n/)
    .map((p) => p.replace(/\s+/g, " ").trim())
    .filter((p) => p.length > 0);
  return { head, paragraphs, credit: `From an edition of ${story.editionYear}. Public domain.` };
}
