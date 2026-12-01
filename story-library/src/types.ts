// The types of the story library. Plain data only: nothing here reads a file or the clock.

export type Shelf = 1 | 3 | 5;

/** What a story is: a ghost story, a dark tale (death, graves, shadows, the uncanny) or neither. */
export type Mark = "ghost" | "dark" | "neither";

/** A line of a Gutenberg file, matched exactly. `occurrence` counts from 1. */
export interface Marker {
  line: string;
  occurrence: number;
}

export interface Fact {
  value: number;
  sourceUrl: string;
  verified: boolean;
  note?: string;
}

export interface AuthorFact {
  /** For example "Jacob Grimm". */
  name: string;
  /** Null only when `ancient` is true. */
  died: number | null;
  /** True for an author with traditional dates, such as Aesop. */
  ancient: boolean;
  sourceUrl: string;
  verified: boolean;
  /** Required when `ancient` is true: says the dates are traditional. */
  note?: string;
}

export interface Facts {
  /** One per author, at least one. The Grimm tales have two. */
  authors: readonly AuthorFact[];
  /** Null when the story has no translator. */
  translatorDied: Fact | null;
  editionYear: Fact;
  /** For example "Household Stories, Macmillan, 1886". */
  editionLabel: string;
}

export interface Source {
  ebook: number;
  /** The URL that was read. */
  urlRead: string;
  /** SHA-256 of the whole file read. Informational. */
  fileSha256: string;
  start: Marker;
  end: Marker;
}

/** What each story is, before its text is fetched. Lives in `data/picks.ts`. */
export interface Pick {
  id: string;
  title: string;
  author: string;
  translator: string | null;
  selection: "first" | "reserve";
  order: number;
  mark: Mark;
  markReason: string;
  ebook: number;
  urls: readonly string[];
  start: Marker;
  end: Marker;
  facts: Facts;
}

/** One stored story. Lives in `data/stories/<id>.ts`. */
export interface StoryRecord {
  id: string;
  title: string;
  author: string;
  translator: string | null;
  selection: "first" | "reserve";
  order: number;
  mark: Mark;
  markReason: string;
  text: string;
  /** SHA-256 of `text`, lower-case hex. */
  textHash: string;
  /** Code points the body font cannot print, such as "U+00E9". */
  unprintable: readonly string[];
  source: Source;
  facts: Facts;
}

export interface Review {
  id: string;
  reviewer: string;
  date: string;
  textHash: string;
  mark: Mark;
  markReason: string;
}

export interface Rejection {
  id: string;
  reviewer: string;
  date: string;
  reason: string;
}

/** What `loadStories` returns. */
export interface Story {
  id: string;
  title: string;
  author: string;
  translator: string | null;
  shelf: Shelf;
  mark: Mark;
  markReason: string;
  text: string;
  status: "reviewed" | "awaiting-review";
  editionYear: number;
}

export interface LoadOptions {
  release: boolean;
}
