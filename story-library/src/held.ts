import type { StoryRecord } from "./types.js";

export type FactProblem =
  | "missing"
  | "unexpected"
  | "no-source"
  | "unverified"
  | "died-too-late"
  | "edition-too-late"
  | "ancient-inconsistent";

export type HeldBackReason =
  | { kind: "unprintable-character"; characters: readonly string[] }
  | {
      kind: "fact";
      fact: "authorDied" | "translatorDied" | "editionYear";
      name?: string;
      problem: FactProblem;
    };

/** The year before which an author and a translator must have died. */
const DIED_BEFORE = 1956;
/** The year before which the edition must have come out. */
const EDITION_BEFORE = 1931;

const hasSource = (url: unknown): boolean => typeof url === "string" && url.startsWith("https://") && url.length > "https://".length;

/**
 * Every reason a story cannot ship because of its facts or its characters. An empty list means the
 * story may ship. It lists every problem, not only the first.
 */
export function heldBackReasons(record: StoryRecord): HeldBackReason[] {
  const reasons: HeldBackReason[] = [];
  const facts = record.facts;
  const fact = (f: "authorDied" | "translatorDied" | "editionYear", problem: FactProblem, name?: string): void => {
    reasons.push(name === undefined ? { kind: "fact", fact: f, problem } : { kind: "fact", fact: f, name, problem });
  };

  const authors = facts?.authors;
  if (!Array.isArray(authors) || authors.length === 0) {
    fact("authorDied", "missing");
  } else {
    for (const author of authors) {
      const name = author.name;
      if (!hasSource(author.sourceUrl)) fact("authorDied", "no-source", name);
      if (author.verified !== true) fact("authorDied", "unverified", name);
      if (author.ancient) {
        if (author.died !== null || typeof author.note !== "string" || author.note.trim() === "") {
          fact("authorDied", "ancient-inconsistent", name);
        }
      } else if (author.died === null || author.died === undefined) {
        fact("authorDied", "missing", name);
      } else if (author.died >= DIED_BEFORE) {
        fact("authorDied", "died-too-late", name);
      }
    }
  }

  const translatorFact = facts?.translatorDied ?? null;
  if (record.translator !== null && translatorFact === null) {
    fact("translatorDied", "missing");
  } else if (record.translator === null && translatorFact !== null) {
    fact("translatorDied", "unexpected");
  } else if (translatorFact !== null) {
    if (!hasSource(translatorFact.sourceUrl)) fact("translatorDied", "no-source");
    if (translatorFact.verified !== true) fact("translatorDied", "unverified");
    if (translatorFact.value >= DIED_BEFORE) fact("translatorDied", "died-too-late");
  }

  const edition = facts?.editionYear;
  if (edition === undefined || edition === null) {
    fact("editionYear", "missing");
  } else {
    if (!hasSource(edition.sourceUrl)) fact("editionYear", "no-source");
    if (edition.verified !== true) fact("editionYear", "unverified");
    if (edition.value >= EDITION_BEFORE) fact("editionYear", "edition-too-late");
  }

  if (record.unprintable.length > 0) {
    reasons.push({ kind: "unprintable-character", characters: [...record.unprintable] });
  }
  return reasons;
}
