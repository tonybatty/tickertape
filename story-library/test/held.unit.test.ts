import { describe, expect, it } from "vitest";
import { heldBackReasons } from "../src/held.js";
import type { AuthorFact, Fact, StoryRecord } from "../src/types.js";

const URL_OK = "https://example.org/source";

// Built inline, with a local helper. `fakeRecord` does not exist until task 6.1.
function record(over: Partial<StoryRecord> & { authors?: AuthorFact[]; translatorDied?: Fact | null; edition?: Fact } = {}): StoryRecord {
  const authors = over.authors ?? [{ name: "Ann Author", died: 1880, ancient: false, sourceUrl: URL_OK, verified: true }];
  const translatorDied = over.translatorDied === undefined ? { value: 1900, sourceUrl: URL_OK, verified: true } : over.translatorDied;
  const edition = over.edition ?? { value: 1890, sourceUrl: URL_OK, verified: true };
  return {
    id: "x",
    title: "X",
    author: "Ann Author",
    translator: translatorDied === null ? null : "Tom Translator",
    selection: "first",
    order: 1,
    mark: "neither",
    markReason: "No.",
    text: "Hello.",
    textHash: "0".repeat(64),
    unprintable: [],
    source: { ebook: 1, urlRead: URL_OK, fileSha256: "0".repeat(64), start: { line: "a", occurrence: 1 }, end: { line: "b", occurrence: 1 } },
    facts: { authors, translatorDied, editionYear: edition, editionLabel: "Tales, Press, 1890" },
    ...(over.unprintable === undefined ? {} : { unprintable: over.unprintable }),
  };
}

const aesop: AuthorFact = {
  name: "Aesop",
  died: null,
  ancient: true,
  sourceUrl: URL_OK,
  verified: true,
  note: "traditional figure of the 6th century BC; no death year is recorded",
};
const jacob: AuthorFact = { name: "Jacob Grimm", died: 1863, ancient: false, sourceUrl: URL_OK, verified: true };
const wilhelm: AuthorFact = { name: "Wilhelm Grimm", died: 1859, ancient: false, sourceUrl: URL_OK, verified: true };

describe("heldBackReasons examples", () => {
  it("passes an ancient author with no year when the other facts pass", () => {
    expect(heldBackReasons(record({ authors: [aesop] }))).toEqual([]);
  });

  it("fails an ancient author who has a year", () => {
    const reasons = heldBackReasons(record({ authors: [{ ...aesop, died: -564 }] }));
    expect(reasons).toEqual([{ kind: "fact", fact: "authorDied", name: "Aesop", problem: "ancient-inconsistent" }]);
  });

  it("passes two authors, and names the one who died too late", () => {
    expect(heldBackReasons(record({ authors: [jacob, wilhelm] }))).toEqual([]);
    const reasons = heldBackReasons(record({ authors: [jacob, { ...wilhelm, died: 1956 }] }));
    expect(reasons).toEqual([{ kind: "fact", fact: "authorDied", name: "Wilhelm Grimm", problem: "died-too-late" }]);
  });

  it("draws the line at 1955 and 1956 for deaths", () => {
    expect(heldBackReasons(record({ authors: [{ ...jacob, died: 1955 }] }))).toEqual([]);
    expect(heldBackReasons(record({ authors: [{ ...jacob, died: 1956 }] }))).toHaveLength(1);
  });

  it("draws the line at 1930 and 1931 for the edition", () => {
    expect(heldBackReasons(record({ edition: { value: 1930, sourceUrl: URL_OK, verified: true } }))).toEqual([]);
    expect(heldBackReasons(record({ edition: { value: 1931, sourceUrl: URL_OK, verified: true } }))).toEqual([
      { kind: "fact", fact: "editionYear", problem: "edition-too-late" },
    ]);
  });

  it("fails an edition source that does not start with https://", () => {
    const reasons = heldBackReasons(record({ edition: { value: 1903, sourceUrl: "http://archive.org/x", verified: true } }));
    expect(reasons).toEqual([{ kind: "fact", fact: "editionYear", problem: "no-source" }]);
  });

  it("returns one reason for each broken fact", () => {
    const reasons = heldBackReasons(
      record({
        authors: [{ ...jacob, died: 1960 }],
        translatorDied: { value: 1900, sourceUrl: "", verified: true },
        edition: { value: 1940, sourceUrl: URL_OK, verified: true },
      }),
    );
    expect(reasons).toHaveLength(3);
  });

  it("reports unprintable characters", () => {
    expect(heldBackReasons(record({ unprintable: ["U+2603"] }))).toEqual([
      { kind: "unprintable-character", characters: ["U+2603"] },
    ]);
  });
});
