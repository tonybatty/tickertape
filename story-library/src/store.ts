import type { Rejection, Review, StoryRecord } from "./types.js";

// Writers for the data files that commands change. Each file is written whole, in one fixed format, so a
// change in git is only the changed records.

const REVIEWS_HEADER = `// Tony's reviews of the stories. Written by \`pnpm stories:review <id>\`, in this fixed format, sorted by id.
// Do not edit by hand. A review is tied to the exact text and ghost line it was made for. If either changes, the review lapses.

import type { Review } from "../types.js";

`;

const REJECTIONS_HEADER = `// Tony's rejections. Written by \`pnpm stories:reject <id>\`, in this fixed format, sorted by id.
// A rejected story is kept, never deleted. To undo a rejection, remove its object from this list in git.

import type { Rejection } from "../types.js";

`;

const STORY_HEADER = `// Written by \`pnpm stories:fetch\`. Do not edit by hand. Changing the text makes every review of this story lapse.

import type { StoryRecord } from "../../types.js";

`;

const IDENTIFIER = /^[A-Za-z_$][A-Za-z0-9_$]*$/;

/** Writes a value as a TypeScript literal: two-space indent, trailing commas, strings through JSON.stringify. */
function literal(value: unknown, depth: number): string {
  if (value === null) return "null";
  if (typeof value === "string") return JSON.stringify(value);
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  const pad = "  ".repeat(depth + 1);
  const close = "  ".repeat(depth);
  if (Array.isArray(value)) {
    if (value.length === 0) return "[]";
    return `[\n${value.map((item) => `${pad}${literal(item, depth + 1)},\n`).join("")}${close}]`;
  }
  const entries = Object.entries(value as Record<string, unknown>).filter(([, v]) => v !== undefined);
  if (entries.length === 0) return "{}";
  const body = entries
    .map(([key, v]) => `${pad}${IDENTIFIER.test(key) ? key : JSON.stringify(key)}: ${literal(v, depth + 1)},\n`)
    .join("");
  return `{\n${body}${close}}`;
}

/** Sorted by id, with a later record for the same id replacing an earlier one. */
function canonical<T extends { id: string }>(records: readonly T[]): T[] {
  const byId = new Map<string, T>();
  for (const record of records) byId.set(record.id, record);
  return [...byId.values()].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}

export function serialiseReviews(reviews: readonly Review[]): string {
  const ordered = canonical(reviews).map((r) => ({
    id: r.id,
    reviewer: r.reviewer,
    date: r.date,
    textHash: r.textHash,
    ghost: r.ghost,
    ghostReason: r.ghostReason,
  }));
  return `${REVIEWS_HEADER}export const REVIEWS: readonly Review[] = ${literal(ordered, 0)};\n`;
}

export function serialiseRejections(rejections: readonly Rejection[]): string {
  const ordered = canonical(rejections).map((r) => ({
    id: r.id,
    reviewer: r.reviewer,
    date: r.date,
    reason: r.reason,
  }));
  return `${REJECTIONS_HEADER}export const REJECTIONS: readonly Rejection[] = ${literal(ordered, 0)};\n`;
}

function orderedFact(f: { value: number; sourceUrl: string; verified: boolean; note?: string }): unknown {
  return { value: f.value, sourceUrl: f.sourceUrl, verified: f.verified, note: f.note };
}

/** One story file: `export const RECORD: StoryRecord = { ... };` with the keys in the order of the type. */
export function serialiseStory(record: StoryRecord): string {
  const f = record.facts;
  const ordered = {
    id: record.id,
    title: record.title,
    author: record.author,
    translator: record.translator,
    selection: record.selection,
    order: record.order,
    ghost: record.ghost,
    ghostReason: record.ghostReason,
    text: record.text,
    textHash: record.textHash,
    unprintable: [...record.unprintable],
    source: {
      ebook: record.source.ebook,
      urlRead: record.source.urlRead,
      fileSha256: record.source.fileSha256,
      start: { line: record.source.start.line, occurrence: record.source.start.occurrence },
      end: { line: record.source.end.line, occurrence: record.source.end.occurrence },
    },
    facts: {
      authors: f.authors.map((a) => ({
        name: a.name,
        died: a.died,
        ancient: a.ancient,
        sourceUrl: a.sourceUrl,
        verified: a.verified,
        note: a.note,
      })),
      translatorDied: f.translatorDied === null ? null : orderedFact(f.translatorDied),
      editionYear: orderedFact(f.editionYear),
      editionLabel: f.editionLabel,
    },
  };
  return `${STORY_HEADER}export const RECORD: StoryRecord = ${literal(ordered, 0)};\n`;
}
