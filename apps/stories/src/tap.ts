import type { Shelf } from "@tickertape/story-library";

export type Pending = Shelf | null;
export type TapResult = { start: Shelf } | { queue: Shelf; finishFeed: true };

/** A tap with no job running starts that shelf. A tap during a job finishes the feed and queues the shelf (the last tap wins). */
export function nextAfterTap(busy: boolean, shelf: Shelf): TapResult {
  return busy ? { queue: shelf, finishFeed: true } : { start: shelf };
}

/** What to print when a job ends. A failed job counts as ended, so a visitor is never stuck behind a failure. */
export function afterJob(pending: Pending): { start: Shelf } | null {
  return pending === null ? null : { start: pending };
}
