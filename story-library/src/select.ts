import { heldBackReasons } from "./held.js";
import type { LoadOptions, Rejection, Review, Shelf, Story, StoryRecord } from "./types.js";
import { SHELVES, SHELF_TARGET, countWords, shelfFor } from "./words.js";

export interface SelectData {
  records: readonly StoryRecord[];
  reviews: readonly Review[];
  rejections: readonly Rejection[];
}

/** The shelf a record sits on, worked out from its text every time. Null when it is over 1,250 words. */
export function shelfOf(record: StoryRecord): Shelf | null {
  return shelfFor(countWords(record.text));
}

/** A Review counts only while it matches the story's current text and ghost line. Compares strings, never hashes. */
export function reviewIsValid(review: Review | undefined, record: StoryRecord): boolean {
  return (
    review !== undefined &&
    review.textHash === record.textHash &&
    review.ghost === record.ghost &&
    review.ghostReason === record.ghostReason
  );
}

function compareActive(a: StoryRecord, b: StoryRecord): number {
  const shelfA = shelfOf(a) ?? 99;
  const shelfB = shelfOf(b) ?? 99;
  if (shelfA !== shelfB) return shelfA - shelfB;
  if (a.ghost !== b.ghost) return a.ghost ? -1 : 1;
  if (a.selection !== b.selection) return a.selection === "first" ? -1 : 1;
  return a.order - b.order;
}

/**
 * The stories that are on the shelves. On each shelf: the eligible first-choice stories in `order`, then
 * as many eligible reserves in `order` as are needed to reach SHELF_TARGET. Eligible means not rejected
 * and not held back. Waiting for review never promotes a reserve. Sorted as Requirement 10.4 says.
 */
export function activeStories(records: readonly StoryRecord[], rejections: readonly Rejection[]): StoryRecord[] {
  const rejected = new Set(rejections.map((r) => r.id));
  const active: StoryRecord[] = [];
  for (const shelf of SHELVES) {
    const eligible = records.filter(
      (r) => shelfOf(r) === shelf && !rejected.has(r.id) && heldBackReasons(r).length === 0,
    );
    const byOrder = (a: StoryRecord, b: StoryRecord): number => a.order - b.order;
    const firsts = eligible.filter((r) => r.selection === "first").sort(byOrder);
    const reserves = eligible.filter((r) => r.selection === "reserve").sort(byOrder);
    active.push(...firsts);
    const needed = Math.max(0, SHELF_TARGET - firsts.length);
    active.push(...reserves.slice(0, needed));
  }
  return active.sort(compareActive);
}

/** Turns the data into the stories an app may show. Every field is copied, so a caller cannot change the data. */
export function selectStories(data: SelectData, options: LoadOptions): Story[] {
  const stories: Story[] = [];
  for (const record of activeStories(data.records, data.rejections)) {
    const shelf = shelfOf(record);
    if (shelf === null) continue;
    const reviewed = data.reviews.some((review) => review.id === record.id && reviewIsValid(review, record));
    if (options.release && !reviewed) continue;
    stories.push({
      id: record.id,
      title: record.title,
      author: record.author,
      translator: record.translator,
      shelf,
      ghost: record.ghost,
      ghostReason: record.ghostReason,
      text: record.text,
      status: reviewed ? "reviewed" : "awaiting-review",
      editionYear: record.facts.editionYear.value,
    });
  }
  return stories;
}

/** The shelves from 1, 3 and 5 that have no ghost story in the list. */
export function shelvesWithoutGhost(stories: readonly { shelf: Shelf; ghost: boolean }[]): Shelf[] {
  return SHELVES.filter((shelf) => !stories.some((s) => s.shelf === shelf && s.ghost));
}
