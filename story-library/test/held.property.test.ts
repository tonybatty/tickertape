import fc from "fast-check";
import { describe, it } from "vitest";
import { heldBackReasons, type HeldBackReason } from "../src/held.js";
import type { AuthorFact, Fact, Facts, StoryRecord } from "../src/types.js";

const URL_OK = "https://example.org/source";

// A sound record, built here because `fakeRecord` does not exist until task 6.1.
function sound(): StoryRecord {
  const author: AuthorFact = { name: "Ann Author", died: 1880, ancient: false, sourceUrl: URL_OK, verified: true };
  const translatorDied: Fact = { value: 1900, sourceUrl: URL_OK, verified: true };
  const editionYear: Fact = { value: 1890, sourceUrl: URL_OK, verified: true };
  const facts: Facts = { authors: [author], translatorDied, editionYear, editionLabel: "Tales, Press, 1890" };
  return {
    id: "x",
    title: "X",
    author: "Ann Author",
    translator: "Tom Translator",
    selection: "first",
    order: 1,
    mark: "neither",
    markReason: "No.",
    text: "Hello.",
    textHash: "0".repeat(64),
    unprintable: [],
    source: { ebook: 1, urlRead: URL_OK, fileSha256: "0".repeat(64), start: { line: "a", occurrence: 1 }, end: { line: "b", occurrence: 1 } },
    facts,
  };
}

interface Break {
  name: string;
  apply: (r: StoryRecord) => StoryRecord;
  expect: (reasons: HeldBackReason[]) => boolean;
}

const factReason = (fact: string, problem: string, name?: string) => (reasons: HeldBackReason[]): boolean =>
  reasons.some((r) => r.kind === "fact" && r.fact === fact && r.problem === problem && (name === undefined || r.name === name));

const withAuthor = (r: StoryRecord, patch: Partial<AuthorFact>): StoryRecord => ({
  ...r,
  facts: { ...r.facts, authors: r.facts.authors.map((a) => ({ ...a, ...patch })) },
});
const withTranslator = (r: StoryRecord, patch: Partial<Fact>): StoryRecord => ({
  ...r,
  facts: { ...r.facts, translatorDied: { ...(r.facts.translatorDied as Fact), ...patch } },
});
const withEdition = (r: StoryRecord, patch: Partial<Fact>): StoryRecord => ({
  ...r,
  facts: { ...r.facts, editionYear: { ...r.facts.editionYear, ...patch } },
});

const authorBreaks: Break[] = [
  { name: "no authors", apply: (r) => ({ ...r, facts: { ...r.facts, authors: [] } }), expect: factReason("authorDied", "missing") },
  { name: "author no source", apply: (r) => withAuthor(r, { sourceUrl: "" }), expect: factReason("authorDied", "no-source", "Ann Author") },
  { name: "author http source", apply: (r) => withAuthor(r, { sourceUrl: "http://example.org" }), expect: factReason("authorDied", "no-source", "Ann Author") },
  { name: "author unverified", apply: (r) => withAuthor(r, { verified: false }), expect: factReason("authorDied", "unverified", "Ann Author") },
  { name: "author died 1956", apply: (r) => withAuthor(r, { died: 1956 }), expect: factReason("authorDied", "died-too-late", "Ann Author") },
  { name: "ancient with a year", apply: (r) => withAuthor(r, { ancient: true, note: "traditional" }), expect: factReason("authorDied", "ancient-inconsistent", "Ann Author") },
  { name: "ancient without a note", apply: (r) => withAuthor(r, { ancient: true, died: null }), expect: factReason("authorDied", "ancient-inconsistent", "Ann Author") },
  { name: "no year, not ancient", apply: (r) => withAuthor(r, { died: null }), expect: factReason("authorDied", "missing", "Ann Author") },
];
const translatorBreaks: Break[] = [
  { name: "translator no source", apply: (r) => withTranslator(r, { sourceUrl: "" }), expect: factReason("translatorDied", "no-source") },
  { name: "translator unverified", apply: (r) => withTranslator(r, { verified: false }), expect: factReason("translatorDied", "unverified") },
  { name: "translator died 1956", apply: (r) => withTranslator(r, { value: 1956 }), expect: factReason("translatorDied", "died-too-late") },
  { name: "translator name, no fact", apply: (r) => ({ ...r, facts: { ...r.facts, translatorDied: null } }), expect: factReason("translatorDied", "missing") },
  { name: "translator fact, no name", apply: (r) => ({ ...r, translator: null }), expect: factReason("translatorDied", "unexpected") },
];
const editionBreaks: Break[] = [
  { name: "missing edition", apply: (r) => ({ ...r, facts: { ...r.facts, editionYear: undefined as unknown as Fact } }), expect: factReason("editionYear", "missing") },
  { name: "edition no source", apply: (r) => withEdition(r, { sourceUrl: "ftp://x" }), expect: factReason("editionYear", "no-source") },
  { name: "edition unverified", apply: (r) => withEdition(r, { verified: false }), expect: factReason("editionYear", "unverified") },
  { name: "edition 1931", apply: (r) => withEdition(r, { value: 1931 }), expect: factReason("editionYear", "edition-too-late") },
];
const printBreaks: Break[] = [
  { name: "unprintable", apply: (r) => ({ ...r, unprintable: ["U+2603"] }), expect: (rs) => rs.some((x) => x.kind === "unprintable-character") },
];

const pick = (breaks: Break[]) => fc.option(fc.constantFrom(...breaks), { nil: undefined });

describe("heldBackReasons", () => {
  it("Property 17: A story ships only with every fact sourced and old enough", () => {
    // Feature: story-library, Property 17: A story ships only with every fact sourced and old enough
    fc.assert(
      fc.property(pick(authorBreaks), pick(translatorBreaks), pick(editionBreaks), pick(printBreaks), (a, t, e, p) => {
        const chosen = [a, t, e, p].filter((b): b is Break => b !== undefined);
        let record = sound();
        for (const b of chosen) record = b.apply(record);
        const reasons = heldBackReasons(record);
        if (chosen.length === 0) return reasons.length === 0;
        return reasons.length > 0 && chosen.every((b) => b.expect(reasons));
      }),
      { numRuns: 100 },
    );
  });
});
