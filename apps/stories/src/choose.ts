import type { Mark, Shelf } from "@tickertape/story-library";
import { SHELF_NUMBERS, nearestShelf } from "./shelves.js";
import type { ShownStory } from "./story.js";
import { SCREEN_TEXT, choiceAnyLabel, choiceDarkLabel } from "./text.js";

// Choosing a story is a plain function: no clock, no storage and no DOM, and its random numbers come in as an argument (Requirement 5.6).

export interface ShelfMemory {
  seen: readonly string[];
  last: string | null;
}
export type Memory = Readonly<Record<Shelf, ShelfMemory>>;

export const emptyMemory: Memory = {
  1: { seen: [], last: null },
  3: { seen: [], last: null },
  5: { seen: [], last: null },
};

export interface Choice {
  shelf: Shelf;
  darkTales: boolean;
  label: string;
}
export interface Offer {
  reason: "no-dark" | "empty-shelf" | "empty-build";
  title: string;
  choices: readonly Choice[];
}
export type Outcome = { kind: "story"; story: ShownStory; memory: Memory } | { kind: "offer"; offer: Offer };

// The same rule as `isDark` of the library, copied so the library's runtime code stays out of the browser bundle.
const isDarkMark = (mark: Mark): boolean => mark === "ghost" || mark === "dark";

export function offerFor(stories: readonly ShownStory[], shelf: Shelf, darkTales: boolean): Offer {
  const onShelf = stories.filter((s) => s.shelf === shelf);
  if (stories.length === 0) return { reason: "empty-build", title: SCREEN_TEXT.offerEmptyBuild, choices: [] };
  if (onShelf.length === 0) {
    const withStories = SHELF_NUMBERS.filter((n) => stories.some((s) => s.shelf === n));
    const near = nearestShelf(shelf, withStories);
    return {
      reason: "empty-shelf",
      title: SCREEN_TEXT.offerEmptyShelf,
      choices: near === null ? [] : [{ shelf: near, darkTales: false, label: choiceAnyLabel(near) }],
    };
  }
  const withDark = SHELF_NUMBERS.filter((n) => n !== shelf && stories.some((s) => s.shelf === n && isDarkMark(s.mark)));
  const near = nearestShelf(shelf, withDark);
  return {
    reason: "no-dark",
    title: SCREEN_TEXT.offerNoDark,
    choices: [
      ...(near === null ? [] : [{ shelf: near, darkTales: true, label: choiceDarkLabel(near) }]),
      { shelf, darkTales: false, label: choiceAnyLabel(shelf) },
    ],
  };
}

export function chooseStory(input: {
  stories: readonly ShownStory[];
  shelf: Shelf;
  darkTales: boolean;
  memory: Memory;
  random: () => number;
}): Outcome {
  const { stories, shelf, darkTales, memory, random } = input;
  const onShelf = stories.filter((s) => s.shelf === shelf);
  const pool = darkTales ? onShelf.filter((s) => isDarkMark(s.mark)) : onShelf;
  if (pool.length === 0) return { kind: "offer", offer: offerFor(stories, shelf, darkTales) };

  const mine = memory[shelf];
  const seen = new Set(mine.seen);
  let kept: readonly string[] = mine.seen;
  let fresh = pool.filter((s) => !seen.has(s.id));
  if (fresh.length === 0) {
    // A new Round: forget the Pool's ids, keep the ids of stories outside the Pool.
    const poolIds = new Set(pool.map((s) => s.id));
    kept = mine.seen.filter((id) => !poolIds.has(id));
    fresh = pool;
  }
  if (fresh.length > 1 && mine.last !== null) fresh = fresh.filter((s) => s.id !== mine.last);
  if (darkTales) {
    const ghosts = fresh.filter((s) => s.mark === "ghost");
    if (ghosts.length > 0) fresh = ghosts;
  }
  const at = Math.max(0, Math.min(Math.floor(random() * fresh.length), fresh.length - 1));
  const story = fresh[Number.isFinite(at) ? at : 0]!;
  const next: ShelfMemory = { seen: [...kept, story.id], last: story.id };
  return { kind: "story", story, memory: { ...memory, [shelf]: next } as Memory };
}
