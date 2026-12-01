import type { SlurList } from "./data/slurs.js";
import { heldBackReasons } from "./held.js";
import { unprintableCharacters } from "./printable.js";
import { screenText } from "./screen.js";
import { activeStories, selectStories, shelfOf, shelvesThinOnDark, shelvesWithoutGhost, type SelectData } from "./select.js";
import { SLUR_NOTICE, describeReason, shelfName, statusOf } from "./status.js";
import type { Shelf, StoryRecord } from "./types.js";
import { DARK_TARGET, SHELF_LIMITS, SHELVES, countWords, isDark } from "./words.js";

export interface CheckResult {
  exitCode: 0 | 1;
  problems: string[];
  notices: string[];
  emptyShelves: Shelf[];
}

export interface CheckOptions {
  release: boolean;
  /** The characters the body font can print. */
  font: ReadonlySet<string>;
  /** SHA-256 of a text, lower-case hex. Passed in so this file has no Node import. */
  sha256: (text: string) => string;
}

const MAX_WORDS = SHELF_LIMITS[5];
const MAX_MARK_REASON = 200;
const MARKS: readonly string[] = ["ghost", "dark", "neither"];

function emptyShelfMessage(shelf: Shelf, waiting: readonly string[]): string {
  const first =
    waiting.length > 0
      ? `  1. Read one of these in the local build: ${waiting.join(", ")}.`
      : "  1. No story on this shelf is waiting for review. Add a story with pnpm stories:fetch, or take one off the rejected list in story-library/src/data/rejections.ts.";
  return [
    `${shelfName(shelf)} would be empty in the release build.`,
    first,
    "  2. Run `pnpm stories:review <id>` for each story you have read.",
  ].join("\n");
}

/** Checks that the library is sound, and with `release` that every shelf would have a story. Pure: no files, no clock. */
export function checkLibrary(data: SelectData, slurs: SlurList, options: CheckOptions): CheckResult {
  const problems: string[] = [];
  const notices: string[] = [];

  const seen = new Set<string>();
  const reportedDuplicates = new Set<string>();
  for (const record of data.records) {
    if (seen.has(record.id) && !reportedDuplicates.has(record.id)) {
      reportedDuplicates.add(record.id);
      problems.push(`Story ${record.id}: the id is used by more than one story. Give each story its own id in picks.ts and in story-library/src/data/stories/.`);
    }
    seen.add(record.id);
  }

  for (const record of data.records) {
    problems.push(...recordProblems(record, slurs, options));
  }

  const known = new Set(data.records.map((r) => r.id));
  for (const review of data.reviews) {
    if (!known.has(review.id)) {
      problems.push(`story-library/src/data/reviews.ts: there is a review for "${review.id}", which is not a story. Remove that review from the file, or check the id.`);
    }
  }
  for (const rejection of data.rejections) {
    if (!known.has(rejection.id)) {
      problems.push(`story-library/src/data/rejections.ts: there is a rejection for "${rejection.id}", which is not a story. Remove that rejection from the file, or check the id.`);
    }
  }

  for (const record of data.records) {
    const reasons = heldBackReasons(record);
    if (reasons.length > 0 && !data.rejections.some((r) => r.id === record.id)) {
      notices.push(`Held back: ${record.id}: ${reasons.map(describeReason).join("; ")}`);
    }
  }
  const awaiting = activeStories(data.records, data.rejections)
    .filter((r) => statusOf(r, data).kind === "awaiting review")
    .map((r) => r.id);
  if (awaiting.length > 0) notices.push(`Awaiting review: ${awaiting.join(", ")}`);
  for (const exception of slurs.exceptions) {
    notices.push(`Screening exception: ${exception.id}, "${exception.term}": ${exception.reason} (approved by ${exception.approvedBy})`);
  }

  const emptyShelves: Shelf[] = [];
  if (options.release) {
    const released = selectStories(data, { release: true });
    for (const shelf of SHELVES) {
      if (released.some((s) => s.shelf === shelf)) continue;
      emptyShelves.push(shelf);
      const waiting = awaiting.filter((id) => {
        const record = data.records.find((r) => r.id === id);
        return record !== undefined && shelfOf(record) === shelf;
      });
      problems.push(emptyShelfMessage(shelf, waiting));
    }
    if (slurs.reviewedBy === null) problems.push(SLUR_NOTICE);
    for (const shelf of shelvesWithoutGhost(released)) {
      notices.push(`${shelfName(shelf)} has no ghost story in the release build.`);
    }
    for (const shelf of shelvesThinOnDark(released)) {
      const n = released.filter((s) => s.shelf === shelf && isDark(s.mark)).length;
      notices.push(`${shelfName(shelf)} has ${n} dark ${n === 1 ? "tale" : "tales"} in the release build, ${DARK_TARGET} wanted.`);
    }
  } else if (slurs.reviewedBy === null) {
    notices.push(SLUR_NOTICE);
  }

  return { exitCode: problems.length > 0 ? 1 : 0, problems, notices, emptyShelves };
}

function recordProblems(record: StoryRecord, slurs: SlurList, options: CheckOptions): string[] {
  const out: string[] = [];
  const id = record.id;
  if (options.sha256(record.text) !== record.textHash) {
    out.push(`Story ${id}: the stored hash does not match the stored text. Restore story-library/src/data/stories/${id}.ts from git, or run pnpm stories:fetch ${id} --replace on purpose (every review of it will lapse).`);
  }
  const words = countWords(record.text);
  if (words > MAX_WORDS) {
    out.push(`Story ${id}: the text has ${words} words, over the limit of ${MAX_WORDS}. Leave the story out. Never trim it.`);
  }
  if (!MARKS.includes(record.mark)) {
    out.push(`Story ${id}: the mark "${String(record.mark)}" is not ghost, dark or neither. Fix mark in picks.ts and fetch again.`);
  }
  const reason = record.markReason;
  if (typeof reason !== "string" || reason.trim() === "" || /[\r\n]/.test(reason) || reason.length > MAX_MARK_REASON) {
    out.push(`Story ${id}: the mark line must be one non-empty line of at most ${MAX_MARK_REASON} characters. Fix markReason in picks.ts and fetch again.`);
  }
  const worked = unprintableCharacters(record.text, options.font);
  if (JSON.stringify(worked) !== JSON.stringify(record.unprintable)) {
    out.push(`Story ${id}: the stored list of unprintable characters is [${record.unprintable.join(", ")}], but the text gives [${worked.join(", ")}]. Run pnpm stories:fetch ${id} --replace to work it out again.`);
  }
  for (const hit of screenText(record.text, slurs.terms)) {
    const allowed = slurs.exceptions.some((e) => e.id === id && e.term === hit.term);
    if (allowed) continue;
    out.push(`Story ${id}: line ${hit.line} has the word "${hit.word}", which is on the slur list as "${hit.term}". The text has not been changed. Tony decides what to do: add an exception in story-library/src/data/slurs.ts if the word is harmless here, or reject the story.`);
  }
  return out;
}

/** The whole text of `pnpm stories:check`. Each problem stands alone, so the publish workflow can show it as it is. */
export function checkReport(result: CheckResult): string {
  const parts: string[] = [];
  if (result.problems.length === 0) parts.push("The library is sound.");
  else parts.push(result.problems.join("\n\n"));
  if (result.notices.length > 0) parts.push(["Notices", ...result.notices.map((n) => `- ${n}`)].join("\n"));
  return `${parts.join("\n\n")}\n`;
}
