import type { SlurList } from "./data/slurs.js";
import { heldBackReasons, type HeldBackReason } from "./held.js";
import { activeStories, reviewIsValid, reviewOrder, shelfOf, shelvesThinOnDark, shelvesWithoutGhost, type SelectData } from "./select.js";
import type { Shelf, StoryRecord } from "./types.js";
import { DARK_TARGET, SHELF_MINUTES, SHELF_TARGET, SHELVES, countWords, isDark } from "./words.js";

export type StatusKind = "reviewed" | "awaiting review" | "rejected" | "reserve" | "held back";

export interface StoryStatus {
  id: string;
  kind: StatusKind;
  detail: string;
}

/** "Shelf 3 (3 minutes)". */
export function shelfName(shelf: Shelf): string {
  const minutes = SHELF_MINUTES[shelf];
  return `Shelf ${shelf} (${minutes} ${minutes === 1 ? "minute" : "minutes"})`;
}

export const SLUR_NOTICE =
  "The slur list has not been read. Read story-library/src/data/slurs.ts, then fill in reviewedBy and reviewedOn.";

const FACT_LABEL = {
  authorDied: "author death year",
  translatorDied: "translator death year",
  editionYear: "edition year",
} as const;

const PROBLEM_TEXT = {
  missing: "is missing",
  unexpected: "is given, but the story has no translator",
  "no-source": "has no https:// source",
  unverified: "is not verified",
  "died-too-late": "is 1956 or later",
  "edition-too-late": "is 1931 or later",
  "ancient-inconsistent": "is marked ancient, but has a year or no note",
} as const;

/** One held-back reason in plain words, naming the Fact (and the author) or the characters. */
export function describeReason(reason: HeldBackReason): string {
  if (reason.kind === "unprintable-character") {
    return `unprintable character: ${reason.characters.join(", ")}`;
  }
  const who = reason.name === undefined ? "" : ` (${reason.name})`;
  return `${FACT_LABEL[reason.fact]}${who} ${PROBLEM_TEXT[reason.problem]}`;
}

function lapsedNote(record: StoryRecord, data: SelectData): string {
  const own = data.reviews.filter((r) => r.id === record.id);
  const last = own[own.length - 1];
  if (last === undefined) return "";
  if (last.textHash !== record.textHash) return "review lapsed: text changed";
  return "review lapsed: mark changed";
}

/** One status for a story, chosen in this order: rejected, held back, reserve, reviewed, awaiting review. */
export function statusOf(record: StoryRecord, data: SelectData): StoryStatus {
  const rejection = [...data.rejections].reverse().find((r) => r.id === record.id);
  if (rejection !== undefined) {
    return { id: record.id, kind: "rejected", detail: `${rejection.reviewer}, ${rejection.date}: ${rejection.reason}` };
  }
  const reasons = heldBackReasons(record);
  if (reasons.length > 0) {
    return { id: record.id, kind: "held back", detail: reasons.map(describeReason).join("; ") };
  }
  const active = activeStories(data.records, data.rejections);
  if (record.selection === "reserve" && !active.some((r) => r.id === record.id)) {
    return { id: record.id, kind: "reserve", detail: "" };
  }
  const valid = data.reviews.find((r) => r.id === record.id && reviewIsValid(r, record));
  if (valid !== undefined) {
    return { id: record.id, kind: "reviewed", detail: `${valid.reviewer}, ${valid.date}` };
  }
  return { id: record.id, kind: "awaiting review", detail: lapsedNote(record, data) };
}

export const statusLine = (s: StoryStatus): string => (s.detail === "" ? s.kind : `${s.kind} (${s.detail})`);

export interface ShelfCounts {
  reviewed: number;
  awaiting: number;
  rejected: number;
  heldBack: number;
  reserve: number;
}

export function countByShelf(data: SelectData, statuses: readonly StoryStatus[]): Record<Shelf, ShelfCounts> {
  const counts = {} as Record<Shelf, ShelfCounts>;
  for (const shelf of SHELVES) counts[shelf] = { reviewed: 0, awaiting: 0, rejected: 0, heldBack: 0, reserve: 0 };
  for (const record of data.records) {
    const shelf = shelfOf(record);
    const status = statuses.find((s) => s.id === record.id);
    if (shelf === null || status === undefined) continue;
    const c = counts[shelf];
    if (status.kind === "reviewed") c.reviewed += 1;
    else if (status.kind === "awaiting review") c.awaiting += 1;
    else if (status.kind === "rejected") c.rejected += 1;
    else if (status.kind === "held back") c.heldBack += 1;
    else c.reserve += 1;
  }
  return counts;
}

/** The ghost, dark tale and thin-shelf notices shared by the status and shelf reports, as lines. */
export function shelfNotices(data: SelectData, slurs: SlurList): string[] {
  const active = activeStories(data.records, data.rejections).flatMap((r) => {
    const shelf = shelfOf(r);
    return shelf === null ? [] : [{ shelf, mark: r.mark }];
  });
  const lines: string[] = [];
  for (const shelf of SHELVES) {
    const n = active.filter((a) => a.shelf === shelf).length;
    if (n < SHELF_TARGET) lines.push(`${shelfName(shelf)} is thin: ${n} active ${n === 1 ? "story" : "stories"}, ${SHELF_TARGET} wanted.`);
  }
  for (const shelf of shelvesWithoutGhost(active)) lines.push(`${shelfName(shelf)} has no ghost story.`);
  for (const shelf of shelvesThinOnDark(active)) {
    const n = active.filter((a) => a.shelf === shelf && isDark(a.mark)).length;
    lines.push(`${shelfName(shelf)} has ${n} dark ${n === 1 ? "tale" : "tales"}, ${DARK_TARGET} wanted.`);
  }
  if (slurs.reviewedBy === null) lines.push(SLUR_NOTICE);
  return lines;
}

/** The whole text of `pnpm stories:status`. A pure function of the data. */
export function statusReport(data: SelectData, slurs: SlurList): string {
  const lines: string[] = ["Story library status", ""];
  const statuses = data.records.map((record) => statusOf(record, data));
  // Tony reads in this order: dark tales first, shortest first.
  reviewOrder(data.records).forEach((record) => {
    const shelf = shelfOf(record);
    const status = statuses.find((s) => s.id === record.id) as StoryStatus;
    lines.push(
      [
        record.id,
        record.title,
        shelf === null ? "no shelf" : `shelf ${shelf}`,
        `${countWords(record.text)} words`,
        record.selection === "first" ? "first choice" : "reserve",
        `mark ${record.mark}`,
        statusLine(status),
      ].join(" | "),
    );
  });
  lines.push("", "Shelf counts");
  const counts = countByShelf(data, statuses);
  for (const shelf of SHELVES) {
    const c = counts[shelf];
    lines.push(
      `${shelfName(shelf)}: ${c.reviewed} reviewed, ${c.awaiting} awaiting review, ${c.rejected} rejected, ${c.heldBack} held back, ${c.reserve} in reserve`,
    );
  }
  const notices = shelfNotices(data, slurs);
  if (notices.length > 0) lines.push("", ...notices);
  return `${lines.join("\n")}\n`;
}
