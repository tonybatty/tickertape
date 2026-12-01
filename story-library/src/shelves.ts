import type { SlurList } from "./data/slurs.js";
import { heldBackReasons } from "./held.js";
import { activeStories, reviewOrder, shelfOf, type SelectData } from "./select.js";
import { SLUR_NOTICE, countByShelf, describeReason, shelfName, statusOf } from "./status.js";
import type { Shelf } from "./types.js";
import { DARK_TARGET, SHELF_LIMITS, SHELF_TARGET, SHELVES, isDark } from "./words.js";

const RANGE: Record<Shelf, string> = {
  1: `up to ${SHELF_LIMITS[1]} words`,
  3: `${SHELF_LIMITS[1] + 1} to ${SHELF_LIMITS[3]} words`,
  5: `${SHELF_LIMITS[3] + 1} to 1,250 words`,
};

/** The whole text of `pnpm stories:shelves`. A pure function of the data. */
export function shelfReport(data: SelectData, slurs: SlurList): string {
  const statuses = data.records.map((record) => statusOf(record, data));
  const counts = countByShelf(data, statuses);
  const active = activeStories(data.records, data.rejections);
  const kindOf = (id: string): string | undefined => statuses.find((s) => s.id === id)?.kind;
  const lines: string[] = ["Shelf report", ""];

  for (const shelf of SHELVES) {
    const c = counts[shelf];
    const onShelf = active.filter((r) => shelfOf(r) === shelf);
    const ghosts = onShelf.filter((r) => r.mark === "ghost").map((r) => r.id);
    const darkCount = onShelf.filter((r) => isDark(r.mark)).length;
    lines.push(`${shelfName(shelf)}, ${RANGE[shelf]}`);
    lines.push(`  Active: ${onShelf.length} of ${SHELF_TARGET} wanted`);
    lines.push(
      c.reviewed === 0
        ? "  Release build: this shelf would be empty in the release build"
        : `  Release build: ${c.reviewed} reviewed`,
    );
    lines.push(`  Local build only: ${c.awaiting} awaiting review`);
    lines.push(`  Rejected: ${c.rejected}. Held back: ${c.heldBack}. In reserve: ${c.reserve}.`);
    lines.push(`  Ghost stories: ${ghosts.length === 0 ? "no ghost story on this shelf" : ghosts.join(", ")}`);
    lines.push(`  Dark tales: ${darkCount} of ${DARK_TARGET} wanted (ghost stories count)`);
    if (darkCount < DARK_TARGET) lines.push(`  Thin on dark tales: ${darkCount} of ${DARK_TARGET} wanted`);
    if (onShelf.length < SHELF_TARGET) {
      lines.push(`  Thin: ${onShelf.length} active ${onShelf.length === 1 ? "story" : "stories"}, ${SHELF_TARGET} wanted`);
    }
    lines.push("");
  }

  lines.push("Held back");
  const held = data.records.filter((r) => heldBackReasons(r).length > 0);
  if (held.length === 0) lines.push("  none");
  for (const record of held) {
    lines.push(`  ${record.id}: ${heldBackReasons(record).map(describeReason).join("; ")}`);
  }
  lines.push("");

  lines.push("Review next, in the order the release build needs them");
  const activeIds = new Set(active.map((r) => r.id));
  const next = reviewOrder(data.records).filter((r) => activeIds.has(r.id) && kindOf(r.id) === "awaiting review");
  if (next.length === 0) lines.push("  nothing is waiting for review");
  for (const record of next) lines.push(`  ${record.id} (shelf ${shelfOf(record)})`);

  if (slurs.reviewedBy === null) lines.push("", SLUR_NOTICE);
  return `${lines.join("\n")}\n`;
}
