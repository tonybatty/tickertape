import { heldBackReasons } from "./held.js";
import type { LoadOptions, Mark, Rejection, Review, Shelf, Story, StoryRecord } from "./types.js";
import { DARK_TARGET, SHELVES, SHELF_TARGET, countWords, isDark, shelfFor } from "./words.js";

export interface SelectData {
  records: readonly StoryRecord[];
  reviews: readonly Review[];
  rejections: readonly Rejection[];
}

/** The shelf a record sits on, worked out from its text every time. Null when it is over 1,250 words. */
export function shelfOf(record: StoryRecord): Shelf | null {
  return shelfFor(countWords(record.text));
}

/** A Review counts only while it matches the story's current text and mark. Compares strings, never hashes. */
export function reviewIsValid(review: Review | undefined, record: StoryRecord): boolean {
  return (
    review !== undefined &&
    review.textHash === record.textHash &&
    review.mark === record.mark &&
    review.markReason === record.markReason
  );
}

/** Ghost stories first, then dark tales, then the rest. */
const MARK_RANK: Readonly<Record<Mark, number>> = { ghost: 0, dark: 1, neither: 2 };

function compareActive(a: StoryRecord, b: StoryRecord): number {
  const shelfA = shelfOf(a) ?? 99;
  const shelfB = shelfOf(b) ?? 99;
  if (shelfA !== shelfB) return shelfA - shelfB;
  if (a.mark !== b.mark) return MARK_RANK[a.mark] - MARK_RANK[b.mark];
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
      mark: record.mark,
      markReason: record.markReason,
      text: record.text,
      status: reviewed ? "reviewed" : "awaiting-review",
      editionYear: record.facts.editionYear.value,
    });
  }
  return stories;
}

/** The shelves from 1, 3 and 5 that have no ghost story in the list. */
export function shelvesWithoutGhost(stories: readonly { shelf: Shelf; mark: Mark }[]): Shelf[] {
  return SHELVES.filter((shelf) => !stories.some((s) => s.shelf === shelf && s.mark === "ghost"));
}

/** The shelves from 1, 3 and 5 with fewer than DARK_TARGET dark tales (ghost stories count) in the list. */
export function shelvesThinOnDark(stories: readonly { shelf: Shelf; mark: Mark }[]): Shelf[] {
  return SHELVES.filter((shelf) => stories.filter((s) => s.shelf === shelf && isDark(s.mark)).length < DARK_TARGET);
}

/**
 * Every record once, in the order Tony reads: dark tales (ghost or dark) before the rest, and within each
 * group the shortest story first, then by id. Does not change its input.
 */
export function reviewOrder(records: readonly StoryRecord[]): StoryRecord[] {
  const sizes = new Map(records.map((r) => [r.id, countWords(r.text)] as const));
  const size = (r: StoryRecord): number => sizes.get(r.id) ?? 0;
  return [...records].sort((a, b) => {
    const darkA = isDark(a.mark) ? 0 : 1;
    const darkB = isDark(b.mark) ? 0 : 1;
    if (darkA !== darkB) return darkA - darkB;
    if (size(a) !== size(b)) return size(a) - size(b);
    return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
  });
}
