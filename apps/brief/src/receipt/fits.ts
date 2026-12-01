import { SECTION_ORDER, SECTIONS_BUILT } from "./sections.js";
import type { Decision, Fit, SectionId } from "./types.js";
import { WORDS } from "./words.js";

/**
 * One Fit per Section whose slice is built, in paper order.
 * `absent` holds the reason for each Section that was not made, `notes` a reason for a Section that is whole.
 */
export function fitsFor(
  ids: readonly SectionId[],
  absent: ReadonlyMap<SectionId, string>,
  decisions: readonly Decision[],
  notes: ReadonlyMap<SectionId, string> = new Map(),
): Fit[] {
  const fits: Fit[] = [];
  for (const id of SECTION_ORDER) {
    if (!SECTIONS_BUILT.includes(id)) continue;
    const missing = absent.get(id);
    if (missing !== undefined) {
      fits.push({ part: id, state: "left-out", reason: missing });
      continue;
    }
    const index = ids.indexOf(id);
    const removed = decisions.some((d) => d.kind === "removed" && d.index === index);
    const shortened = decisions.some((d) => d.kind === "variant" && d.index === index);
    if (removed) fits.push({ part: id, state: "left-out", reason: WORDS.overBudget });
    else if (shortened) fits.push({ part: id, state: "shortened", reason: WORDS.yesterdayLeftOut });
    else fits.push({ part: id, state: "full", reason: notes.get(id) ?? null });
  }
  return fits;
}
