# Design Document

## Overview

The story library is a small package with one job: hand the apps the stories they may print, and refuse to hand over any story that has not earned its place.

```
Gutenberg file (read once, by pnpm stories:fetch)
   --extractLines (two exact marker lines)--> lines
   --makeText (drop illustrations, join paragraph lines)--> Text
   --sha256, countWords, unprintable list--> Story_Record, committed in src/data/stories/<id>.ts

picks.ts (what each story is, with facts) + stories/<id>.ts + reviews.ts + rejections.ts
   --selectStories(data, reviews, rejections, { release })--> Story[]     (loadStories)
   --checkLibrary / statusReport / shelfReport-->  text for Tony and the publish workflow
```

Three kinds of data change at three speeds. The Story_Records change only when `stories:fetch --replace` is run on purpose. The Reviews and Rejections change when Tony runs a command. Everything else is code.

Nothing in `story-library/src/` imports a Node module, and nothing in `story-library/src/index.ts` or the files it imports touches the network, the file system or the clock, so an app bundles it for a browser. The commands, the fetch logic and the screening list sit in `src/` outside that import graph. Only `story-library/scripts/` talks to Node.

The Story dispenser and the Morning Paper call `loadStories` and nothing else. This spec decides nothing about either app.

## Research

Findings from the research file `docs/research/story-candidates.md` and from the code in `kit/core`, with the decision each one drove.

1. **Ghost stories are scarce.** One story from the five editions is both a ghost story and under 1,250 words: Poe's "Shadow, a Parable". Shelves 1 and 3 have none. *Decision:* the library does not hide it. It stores `ghost` and `ghostReason` for every story, offers `shelvesWithoutGhost`, and the status, shelf and check commands say so in plain words. The ghost switch itself is the apps' work.
2. **Counting words.** Spaces alone undercount Poe, who joins clauses with em dashes. Splitting on dashes too gives a higher, safer count. *Decision:* one function, `countWords`, splits on white space, `—` and `–`, and counts pieces with a letter or digit. The research table was made with this exact rule.
3. **Hard-wrapped text.** Gutenberg files wrap at about 70 characters, and Poe's file indents every line by six spaces. `layout` breaks a line at every `\n`, so unjoined text would print ragged. *Decision:* the stored Text has each paragraph on one line, with a blank line between paragraphs. The join changes no letter and no word, and the review hash covers the joined Text, so what Tony reads on screen is what he approves.
4. **No year in some files.** The Chekhov and Poe files carry no edition year. *Decision:* the year is a Fact with its own source, and the research file says which years are upper bounds. Aesop is a traditional figure of the 6th century BC and has no death year, so his author Fact has `died` `null`, `ancient` true and a `note`, and no invented year is stored. Only the translator's death year (Townsend, 1900) and the edition year decide his stories. The Grimm tales have two authors, so a story has a list of author Facts, one for Jacob Grimm (1863) and one for Wilhelm Grimm (1859).
5. **Gutenberg was down on 1 December.** The site answered 503 all evening. The files were read from a mirror with the same ebook numbers. *Decision:* each pick lists URLs, and the pin that matters is the Text_Hash of the extracted story, not the hash of the whole file. A different mirror that gives the same marker lines gives the same hash.
6. **The Grimm file is a Dover reprint.** Its front matter says it is an unabridged republication of the 1886 Macmillan book. *Decision:* `editionYear` is 1886, and the Fact's `note` says the file is the 1963 reprint. Tony sees this when he reads the facts.
7. **The font is the printability rule.** `bodyFont.characters` in `kit/core/src/raster/fonts/faces.ts` holds 1,024 characters, including curly quotes, dashes and accented Latin letters. All 18 picks use only these. The check imports `bodyFont` from `@tickertape/core`. *Decision:* `kit/core/package.json` has no `main` or `exports`, so the package name does not resolve today. The browser-printing spec adds `"exports": { ".": "./src/index.ts" }`. Task 1 here adds the same line if it is still missing, and changes nothing else in `kit/core`.
8. **The loader must stay small.** An app bundles `loadStories`. The font table (a large file), `node:crypto` and the slur list must not come with it. *Decision:* the hash is computed when the text is stored, and `loadStories` compares strings. The slur check, the font check and the review commands run in Node only.
9. **A review that the agent could record is worth nothing.** *Decision:* `stories:review` and `stories:reject` need a terminal on standard input, and ask Tony to type a word. A build, a hook or an agent has no terminal, so it cannot record a review by accident or on purpose.
10. **Reserves.** Tony wants to swap a reserve in on Wednesday without a new build. A reserve moves up only when a first-choice story is rejected or held back, never because it is waiting for review. *Decision:* `activeStories` decides this in one function. Reserves that Tony reviews early stay in reserve until they are needed, and keep their Review.
11. **TypeScript as data.** Apps import at build time under Vite, and the tests run in Node. A TypeScript module that exports an object literal works in both with no loader and no JSON import flag (`tsconfig.base.json` does not set `resolveJsonModule`). *Decision:* every data file is a TypeScript module written by a script in one fixed format.
12. **The release bundle must not hold unreviewed text.** `loadStories({ release: true })` leaves out an unreviewed story, but its text is still in the story file, and an app that imports `data/index.ts` bundles every story file. Anyone could read it in the page source. *Decision:* a Vite plugin, `storyLibraryRelease`, runs while the app is built. When `TICKERTAPE_RELEASE=1`, it replaces each story module that the release result does not contain with the same record and an empty `text`. `loadStories` needs no change, because it never returns those stories in a release build. A test builds a real bundle and looks for the text.
13. **Publish and the slur list.** Tony's Wednesday list says "check the slur list". *Decision:* the library cannot know that he did, so the list has `reviewedBy` and `reviewedOn`, and only `stories:check --release` insists that they are filled in.

## Architecture

```
story-library/
  package.json              name, exports ".", devDependencies
  tsconfig.json             include src, scripts, test
  .cache/gutenberg/         the files that fetch read (ignored by git)
  src/
    index.ts                the public exports (Requirement 1)
    types.ts                Story, StoryRecord, Review, Rejection, Fact, Marker
    words.ts                countWords, shelfFor, SHELVES, SHELF_LIMITS, SHELF_MINUTES, SHELF_TARGET
    held.ts                 heldBackReasons(record): public-domain facts and unprintable list
    select.ts               activeStories, reviewIsValid, selectStories, shelvesWithoutGhost
    load.ts                 loadStories
    text.ts                 extractLines, makeText         (used by fetch and tests)
    printable.ts            unprintableCharacters(text, characters)
    screen.ts               screenText(text, terms)
    store.ts                serialiseReviews, serialiseRejections, serialiseStory
    status.ts               statusOf, statusReport
    shelves.ts              shelfReport
    check.ts                checkLibrary
    commands/
      io.ts                 the Io interface
      review.ts reject.ts   runReview, runReject
      fetch.ts              runFetch (the network call is passed in)
    data/
      picks.ts              the 18 definitions, in the order of Requirement 17
      index.ts              STORIES: the 18 records, imported one by one
      stories/<id>.ts       one Story_Record each, with the Text
      reviews.ts            REVIEWS (written by stories:review)
      rejections.ts         REJECTIONS (written by stories:reject)
      slurs.ts              SLUR_LIST
  scripts/
    fetch.ts review.ts reject.ts status.ts shelves.ts check.ts   one file each, a thin main over the pure parts
    io.ts                   the Node version of Io (terminal, git name, local date, files, hash, font, cache)
    release-plugin.ts       storyLibraryRelease, the Vite plugin of Requirement 18
  test/                     tests, arbitraries.ts, and fakes/ with one file per fake:
    fakes/records.ts        fakeRecord(overrides)
    fakes/io.ts             fakeIo(options)
    fakes/fetch.ts          fakeFetch(files)
```

`src/index.ts` imports only `types.ts`, `words.ts`, `held.ts`, `select.ts`, `load.ts`, `data/index.ts`, `data/reviews.ts`, `data/rejections.ts` and the story files that `data/index.ts` names. Nothing in `src/` imports a `node:` module. The Node parts are in `scripts/`. A test reads these import lists and fails if a file outside that set, `node:` or `@tickertape/core` appears in them (Requirement 1.5).

`package.json` has `exports` for `"."` (`./src/index.ts`) and `"./release-plugin"` (`./scripts/release-plugin.ts`). The second is Node-side code, outside the import graph above.

Root `package.json` gets six scripts, in the way `sample:raster` is wired:

```
"stories:fetch":   "node --import ./kit/core/scripts/register.mjs story-library/scripts/fetch.ts",
"stories:review":  "node --import ./kit/core/scripts/register.mjs story-library/scripts/review.ts",
"stories:reject":  "node --import ./kit/core/scripts/register.mjs story-library/scripts/reject.ts",
"stories:status":  "node --import ./kit/core/scripts/register.mjs story-library/scripts/status.ts",
"stories:shelves": "node --import ./kit/core/scripts/register.mjs story-library/scripts/shelves.ts",
"stories:check":   "node --import ./kit/core/scripts/register.mjs story-library/scripts/check.ts"
```

`pnpm stories:review <id>` passes `<id>` through as `process.argv[2]`. `pnpm stories:check --release` passes `--release`.

## Components and Interfaces

### Types (Requirements 1, 2, 4, 8, 9)

```ts
export type Shelf = 1 | 3 | 5;
export interface Marker { line: string; occurrence: number }           // occurrence counts from 1

export interface Fact { value: number; sourceUrl: string; verified: boolean; note?: string }
export interface AuthorFact {
  name: string;                      // "Jacob Grimm"
  died: number | null;               // null only when ancient is true
  ancient: boolean;                  // true for an author with traditional dates, such as Aesop
  sourceUrl: string; verified: boolean;
  note?: string;                     // required when ancient: says the dates are traditional
}
export interface Facts {
  authors: readonly AuthorFact[];    // one per author, at least one; Grimm has two
  translatorDied: Fact | null;       // null when the story has no translator
  editionYear: Fact;
  editionLabel: string;              // "Household Stories, Macmillan, 1886"
}
export interface Source {
  ebook: number;
  urlRead: string;                   // the URL that was read
  fileSha256: string;                // of the whole file read; informational
  start: Marker;
  end: Marker;
}
export interface Pick {              // data/picks.ts
  id: string; title: string; author: string; translator: string | null;
  selection: "first" | "reserve"; order: number;
  ghost: boolean; ghostReason: string;
  ebook: number; urls: readonly string[]; start: Marker; end: Marker;
  facts: Facts;
}
export interface StoryRecord {       // data/stories/<id>.ts
  id: string; title: string; author: string; translator: string | null;
  selection: "first" | "reserve"; order: number;
  ghost: boolean; ghostReason: string;
  text: string; textHash: string;    // sha-256 of text, lower-case hex
  unprintable: readonly string[];    // ["U+00E9", ...]
  source: Source; facts: Facts;
}
export interface Review    { id: string; reviewer: string; date: string; textHash: string; ghost: boolean; ghostReason: string }
export interface Rejection { id: string; reviewer: string; date: string; reason: string }
export interface Story {             // what loadStories returns
  id: string; title: string; author: string; translator: string | null;
  shelf: Shelf; ghost: boolean; ghostReason: string; text: string;
  status: "reviewed" | "awaiting-review";
  editionYear: number;
}
export interface LoadOptions { release: boolean }
```

`Story` has the nine fixed names and `editionYear`. The data files never hold a `shelf`: it is `shelfFor(countWords(text))` every time (Requirement 3.3).

### Words and shelves (Requirement 3)

```ts
export const SHELVES: readonly Shelf[] = [1, 3, 5];
export const SHELF_LIMITS: Readonly<Record<Shelf, number>> = { 1: 250, 3: 750, 5: 1250 };
export const SHELF_MINUTES: Readonly<Record<Shelf, number>> = { 1: 1, 3: 3, 5: 5 };
export const SHELF_TARGET = 4;
export function countWords(text: string): number;     // split /[\s\u2014\u2013]+/, count pieces matching /[\p{L}\p{N}]/u
export function shelfFor(words: number): Shelf | null; // 1 if <= 250, 3 if <= 750, 5 if <= 1250, else null
```

### Getting the text (Requirement 2)

```ts
export function extractLines(file: string, start: Marker, end: Marker):
  { ok: true; lines: string[] } | { ok: false; message: string };
export function makeText(lines: readonly string[]): string;
```

`extractLines` normalises line endings and drops a leading byte order mark. It counts exact whole-line matches (no trimming, no case change) to find the `occurrence`-th start and end lines, and returns the lines between them. It returns a failure, with a message that names the marker, when a marker is missing or the end is not after the start.

`makeText` does the three steps of Requirement 2.5 in order. It removes illustration blocks: a block begins at a line whose trimmed text starts with `[Illustration` and ends on the first line where the count of `[` minus the count of `]` since the block began reaches zero. It drops the blank lines at the start and the end. Then it groups the remaining lines into paragraphs at the blank lines, trims each line, and joins a paragraph's lines with one space, except after a line that ends in `—` or `--` and before a line that starts with `—` or `--`, where it joins with nothing. Paragraphs are joined with `"\n\n"`.

`scripts/fetch.ts` calls these, works out `sha256`, `countWords`, `shelfFor` and `unprintableCharacters`, and writes the record with `serialiseStory`. It uses `fetch` from Node 22, one request at a time, and no retry loop beyond trying the next URL. It prints, for each story, the id, the word count and shelf, the first 80 characters of the Text, and the Text_Hash. It never touches `reviews.ts` or `rejections.ts`.

### Facts and held back (Requirements 4, 5)

```ts
export type HeldBackReason =
  | { kind: "unprintable-character"; characters: readonly string[] }
  | { kind: "fact"; fact: "authorDied" | "translatorDied" | "editionYear"; name?: string; problem: "missing" | "no-source" | "unverified" | "died-too-late" | "edition-too-late" | "ancient-inconsistent" };
export function heldBackReasons(record: StoryRecord): HeldBackReason[];
```

`heldBackReasons` returns no reason when every present Fact (each author Fact, the translator Fact and the edition Fact) has an `https://` `sourceUrl` and `verified` true, `authors` is not empty, every author with a `died` year and the translator died before 1956, every `ancient` author has `died` `null` and a non-empty `note` (and an author without `ancient` has a year; the `name` is on the reason when an author Fact is the problem), `editionYear.value` is below 1931, a story with a translator has a `translatorDied` Fact and a story with `translator` null has none, and `unprintable` is empty. It lists every problem, not only the first.

```ts
export function unprintableCharacters(text: string, characters: ReadonlySet<string>): string[]; // code points as "U+XXXX", sorted, unique, "\n" allowed
```

### Screening (Requirement 6)

```ts
export interface Hit { term: string; line: number; word: string }
export function screenText(text: string, terms: readonly string[]): Hit[];
```

`screenText` reads the text line by line (`\n`), turns `’` and `‘` into `'`, splits each line into words on anything that is not a letter, a digit or an apostrophe (so `_`, `-`, `—`, `–`, spaces and punctuation end a word), trims apostrophes from the ends of a word, lower-cases it, and reports a hit for each word that equals a term. A word that only contains a term is no hit. Possessives and plurals are separate entries in the list, because the list is data that Tony can read. The text is not changed and the function reads nothing else.

`SLUR_LIST` is `{ reviewedBy: string | null; reviewedOn: string | null; terms: readonly string[]; exceptions: readonly { id: string; term: string; reason: string; approvedBy: string }[] }`. The file starts with a comment that tells Tony what to do: read the terms, add or remove any, then fill in `reviewedBy` and `reviewedOn`. The agent that builds the task writes the starting terms from well-known lists of slurs in English, and keeps the list in lower case. This document does not repeat them.

### Choosing stories (Requirements 8, 10, 14)

```ts
export function reviewIsValid(review: Review | undefined, record: StoryRecord): boolean;
export function activeStories(records: readonly StoryRecord[], rejections: readonly Rejection[]): StoryRecord[];
export function selectStories(
  data: { records: readonly StoryRecord[]; reviews: readonly Review[]; rejections: readonly Rejection[] },
  options: LoadOptions,
): Story[];
export function shelvesWithoutGhost(stories: readonly { shelf: Shelf; ghost: boolean }[]): Shelf[];
export function loadStories(options: LoadOptions): Story[];     // selectStories over the stored data
```

`reviewIsValid` is true when a review exists and its `textHash`, `ghost` and `ghostReason` equal the record's. It compares strings. It does not hash.

`activeStories` does the work of Requirement 10.2 for each shelf. A record is eligible when it has no Rejection and `heldBackReasons` is empty. The first-choice eligible stories come first, in `order`. If there are fewer than `SHELF_TARGET`, eligible reserves follow, in `order`, until the count is `SHELF_TARGET` or none are left. The result is sorted as Requirement 10.4 says: shelf, ghost first, first choice before reserve, `order`.

`selectStories` calls `activeStories`, then keeps the stories with a valid review for a release, and all of them for a local build, marking each. It copies every field it returns, so no caller can change the stored data.

### Status, shelves, check (Requirements 11, 12, 13)

```ts
export type StatusKind = "reviewed" | "awaiting review" | "rejected" | "reserve" | "held back";
export interface StoryStatus { id: string; kind: StatusKind; detail: string }
export function statusOf(record, data): StoryStatus;
export function statusReport(data, slurs): string;
export function shelfReport(data, slurs): string;
export interface CheckResult { exitCode: 0 | 1; problems: string[]; notices: string[]; emptyShelves: Shelf[] }
export function checkLibrary(data, slurs, options: { release: boolean; font: ReadonlySet<string>; sha256: (text: string) => string }): CheckResult;
```

`statusOf` applies the order in Requirement 11.2. `statusReport` and `shelfReport` return the whole text of the command, so a test compares text and the script only prints it. `checkLibrary` takes the font set and the hash function as arguments, so the pure part has no Node import. The script passes `bodyFont.characters` and `node:crypto`.

An empty-shelf message reads:

```
Shelf 3 (3 minutes) would be empty in the release build.
  1. Read one of these in the local build: grimm-mr-korbes, grimm-the-death-of-the-hen.
  2. Run `pnpm stories:review <id>` for each story you have read.
```

When the shelf has no story that is awaiting review (all are rejected or held back), step 1 says `No story on this shelf is waiting for review. Add a story with pnpm stories:fetch, or take one off the rejected list in story-library/src/data/rejections.ts.`

### The commands that write (Requirements 8, 9)

```ts
export interface Io {
  isTTY: boolean;
  ask(question: string): Promise<string>;
  print(line: string): void;
  gitUserName(): string;                         // "" when not set
  today(): string;                               // YYYY-MM-DD, local time
  readFile(path: string): string;
  writeFile(path: string, text: string): void;   // temporary file, then rename
  sha256(text: string): string;                  // lower-case hex; node:crypto in scripts/io.ts
  fontCharacters(): ReadonlySet<string>;         // bodyFont.characters; from @tickertape/core in scripts/io.ts
  readCache(name: string): string | null;        // a saved Gutenberg file under .cache/gutenberg/, or null
  writeCache(name: string, text: string): void;
  data(): CommandData;                           // the stories, reviews, rejections and picks the command works on
}
export interface CommandData {
  records: readonly StoryRecord[];
  reviews: readonly Review[];
  rejections: readonly Rejection[];
  picks: readonly Pick[];
}
export async function runReview(argv: readonly string[], io: Io): Promise<0 | 1>;
export async function runReject(argv: readonly string[], io: Io): Promise<0 | 1>;
export async function runFetch(argv: readonly string[], io: Io, fetchText: (url: string) => Promise<string>): Promise<0 | 1>;
```

`runFetch` gets the hash, the font set and the cache from `io`, and the network from `fetchText`, so it has no `node:` import. Only `scripts/fetch.ts` passes Node's `fetch`.

The three commands read their data only through `io.data()`, never by importing `STORIES`, `REVIEWS`, `REJECTIONS` or `PICKS`. `scripts/io.ts` returns `{ records: STORIES, reviews: REVIEWS, rejections: REJECTIONS, picks: PICKS }`. A test passes a fake data set or a fake pick through `fakeIo({ data })`. `runReview` and `runReject` look the id up in `io.data().records`, and `runFetch` looks it up in `io.data().picks`.

`runReview`, `runReject` and `runFetch` hold all the logic. `scripts/review.ts` builds the Node `Io` and calls them. Tests call them with a fake `Io`. Both write only `src/data/reviews.ts` or `src/data/rejections.ts`, and only after Tony's answer.

`serialiseReviews` and `serialiseRejections` write the whole file: a header comment, the import of the type, `export const REVIEWS: readonly Review[] = [` then one object per record sorted by `id`, each key on its own line, two-space indent, strings written with `JSON.stringify`, a trailing comma, and a final newline.

### Data files (Requirements 2, 17)

`picks.ts` holds the 18 definitions. The ids, selections and orders are in Requirement 17. The markers, ebook numbers and URLs are the "Extraction markers" table in `docs/research/story-candidates.md`. The facts and their sources are the "Public domain facts" table in the same file. The ghost line for every story is the "ghost, and why" column of that file, shortened to at most 200 characters where needed.

The URL for an ebook is `https://mirror.csclub.uwaterloo.ca/gutenberg/<d1>/<d2>/<d3>/<n>/<file>`, where `<d1>/<d2>/...` are the digits of the ebook number except the last, and `<file>` is `<n>-0.txt` or `<n>.txt`. The research file gives the exact URL that was read for each. The second URL is `https://www.gutenberg.org/cache/epub/<n>/pg<n>.txt`.

Each story file exports one constant, `RECORD: StoryRecord`, written by `serialiseStory` with the keys in the order of the type. `data/index.ts` imports each record by name and exports `STORIES` in the order of Requirement 17. A test checks that every file in `data/stories/` is in `STORIES`, and that every pick has a file.

### The release bundle (Requirement 18)

```ts
// story-library/scripts/release-plugin.ts
export function releaseStoryIds(data: SelectData): string[];                              // ids of selectStories(data, { release: true })
export function releaseModuleSource(record: StoryRecord, keep: ReadonlySet<string>): string; // serialiseStory(record), or with text "" when not kept
export function storyLibraryRelease(options?: { release?: boolean; data?: SelectData }): {
  name: string; enforce: "pre"; transform(code: string, id: string): string | null;
};
```

`SelectData` is the `{ records, reviews, rejections }` type of `selectStories`. `storyLibraryRelease` is a Vite plugin written as a plain object, so the file imports nothing from `vite`. `release` defaults to `process.env.TICKERTAPE_RELEASE === "1"`, and `data` to the stored data. When `release` is false, `transform` returns `null` for every module. When it is true, `transform` returns `null` unless `id` ends in `story-library/src/data/stories/<id>.ts` for a stored record. For such a module it returns `releaseModuleSource(record, keep)`, where `keep` is the set of `releaseStoryIds`. A record that is not kept goes out as the same record with `text: ""`. The `textHash` stays, so `reviewIsValid` (which compares strings) is unchanged, and nothing else in the record is text.

The check that matters is the bundle test. It uses `build` from `vite` with `write: false`, a temporary entry file that imports `loadStories` and logs the result, `mode: "production"`, `logLevel: "silent"` and the plugin. For each stored story it picks a probe: the longest run of at least 40 printable ASCII characters in the Text that has no quote, backslash or line break (the test fails if a Text has none), so that the bundler's string escaping cannot hide it. It then looks for each probe in the bundle's output. A probe that is in the release result must be in the output, and any other probe must not. The test reads the release result from `selectStories` on the same data it gives the plugin, so it holds for any reviews and rejections.

## Data Models

Plain data throughout. The only mutable files are `reviews.ts` and `rejections.ts`, and each is rewritten whole in one format. A Review ties a story to its exact text by `textHash`. The record of a story that was fetched never changes unless `stories:fetch --replace` is run, and then every Review for it lapses because the hash changed.

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system. Each one below names the requirement it checks. Tests use fast-check with at least 100 runs, and each test is named after its property.*

### Property 1: Words are counted by the one rule

For any list of tokens and any separators drawn from white space, `—` and `–`, `countWords` of the joined text equals the number of tokens that contain a letter or digit. Adding or removing separators between tokens never changes the count.

**Validates: Requirements 3.1, 3.5**

### Property 2: A story sits on the shortest shelf it fits

For any whole number `n`, `shelfFor(n)` is the smallest shelf whose limit is at least `n`, or `null` when `n` is over 1,250. It never gives a shelf with a lower limit than `n`, and a larger `n` never gives a shorter shelf.

**Validates: Requirements 3.2, 3.3**

### Property 3: The joined text keeps every character and every word

For any list of lines that holds no illustration block, the characters of `makeText(lines)` with white space removed equal the characters of the lines with white space removed, in the same order, and `countWords` of the two agree.

**Validates: Requirements 2.5, 5.4**

### Property 4: Illustration blocks leave and nothing else does

For any lines with illustration blocks inserted, `makeText` gives the same result as for the lines without them, and gives the same result when a block spans several lines.

**Validates: Requirement 2.5**

### Property 5: Joining is idempotent

For any lines, `makeText(makeText(lines).split("\n"))` equals `makeText(lines)`.

**Validates: Requirement 2.5**

### Property 6: Extraction returns exactly the lines between the markers

For any list of lines, with any lines repeated, and any two marker positions that are in order, `extractLines` returns the lines strictly between the `occurrence`-th matches, unchanged and in order. When a marker is absent, or the end is not after the start, it returns a failure and no lines.

**Validates: Requirements 2.4, 2.6**

### Property 7: A review is tied to the exact text and the ghost line

For any story and any Review made from it, `reviewIsValid` is true. For any change of one character in the Text (so a different `textHash`), or any change to `ghost` or `ghostReason`, it is false. A Review of another story's hash is false.

**Validates: Requirements 7.5, 8.4, 8.8**

### Property 8: The release build holds only reviewed, active stories

For any records, reviews and rejections, every story that `selectStories` returns with `release: true` is Active, has a valid Review, is not rejected and is not Held_Back, and has `status` `reviewed`.

**Validates: Requirements 14.1, 14.3**

### Property 9: The local build shows the same stories, marked

For any data, the stories of `release: true` are all in the `release: false` result with the same fields. Every other story in the local result has `status` `awaiting-review` and no valid Review. No story is in both lists with a different shelf or Text.

**Validates: Requirements 14.2, 14.5, 14.6**

### Property 10: A reserve moves up only when it is needed

For any records and rejections, on each shelf the Active stories are the eligible first-choice stories, followed by as many eligible reserves, in `order`, as are needed to reach `SHELF_TARGET`. A first-choice story that is eligible is always Active. A reserve is never Active while the shelf already has `SHELF_TARGET` eligible first-choice stories. Waiting for review does not make a reserve Active.

**Validates: Requirements 10.2, 10.3, 9.5**

### Property 11: A rejection loses nothing

For any records and a Rejection of one of them, the list of records is unchanged, the story's Text and Reviews are unchanged, `statusOf` gives `rejected`, and the story is in no result of `selectStories`.

**Validates: Requirements 9.4, 9.7, 14.3**

### Property 12: Every story has exactly one status, in the order given

For any data, `statusReport` lists each story once. A rejected story is `rejected` whatever else is true. A Held_Back story that is not rejected is `held back`. A reserve that is not Active and is neither rejected nor held back is `reserve`. A story with a valid Review is `reviewed`, and every other story is `awaiting review`.

**Validates: Requirements 11.2, 11.3**

### Property 13: The check names every empty shelf

For any data, the shelves named in the `--release` messages of `checkLibrary` are exactly the shelves for which `selectStories(..., { release: true })` has no story. The exit code is 1 when at least one is named, and the messages do not name a shelf that has a story.

**Validates: Requirements 13.4, 13.7**

### Property 14: The check fails for each broken rule and says which

For any sound data and any one of the breaks (a stored hash that is not the hash of the text, a Text over 1,250 words, an empty or two-line `ghostReason`, a duplicate id, a Review for an unknown id, a stored unprintable list that is wrong, a screening hit), `checkLibrary` gives exit code 1 and one problem that names the story. Held_Back and awaiting stories alone give exit code 0 with notices.

**Validates: Requirements 13.2, 13.3, 3.4, 7.2**

### Property 15: Screening finds whole words and changes nothing

For any text and any term, a text that holds the term as a whole word, in any case, with any of the ending characters of Requirement 6.2 around it, gives a hit with the right line. A text where the term is inside a longer word gives none. The text is equal before and after.

**Validates: Requirements 6.2, 6.3, 6.4**

### Property 16: An unprintable character holds a story back and leaves the text alone

For any Text and any set of characters, `unprintableCharacters` returns exactly the characters of the Text that are not in the set and are not `\n`, as code points, sorted. A story with a non-empty list is Held_Back with the reason `unprintable-character`, and its Text is not changed.

**Validates: Requirements 5.1, 5.3, 5.4**

### Property 17: A story ships only with every fact sourced and old enough

For any facts, `heldBackReasons` is empty exactly when every present Fact (each author, the translator, the edition) has an `https://` source and `verified` true, there is at least one author, every author with a death year and the translator died before 1956, every ancient author has no year and a note, the edition is before 1931, a translated story has a translator Fact and an untranslated one has none, and the unprintable list is empty. Each broken condition gives at least one reason that names the Fact (and the author's name for an author Fact).

**Validates: Requirements 4.1, 4.3, 4.4**

### Property 18: Output is in the same order every time

For any data, `selectStories` returns stories sorted by shelf, then ghost first, then first choice before reserve, then `order`. Two calls give equal results, and a change to a returned story does not change the next call.

**Validates: Requirements 10.4, 14.4, 1.6**

### Property 19: The ghost report is honest

For any list of stories, `shelvesWithoutGhost` returns exactly the shelves from 1, 3 and 5 that have no story with `ghost` true.

**Validates: Requirements 7.3, 11.4, 12.3**

### Property 20: The files that commands write are canonical

For any list of Reviews or Rejections in any order, `serialiseReviews` and `serialiseRejections` give the same text, sorted by `id`. Reading the text back and writing it again gives the same text. A later Review for the same id replaces the earlier one.

**Validates: Requirements 8.4, 8.6, 9.4**

### Property 21: The commands refuse without a terminal

For any arguments and any answers, `runReview` and `runReject` with `isTTY` false return 1, write no file and print the message of Requirement 8.2. With `isTTY` true and an answer that is not `yes`, `runReview` writes no file. With three empty reasons, `runReject` writes no file.

**Validates: Requirements 8.2, 8.3, 9.2, 9.3**

### Property 22: The release bundle holds no unreviewed text

For any records, reviews and rejections, `releaseModuleSource(record, keep)` has the record's full `text` when its id is in `keep`, and has `text` `""` and every other field of the record unchanged when it is not. For any record that is not kept, no sentence of its text is in the source. The plugin's `transform` returns `null` for every module when `release` is false, and for every module that is not a story file.

**Validates: Requirements 18.2, 18.3**

## Unit and golden tests

These are example tests, not properties:

- **The 18 picks**: ids, selections and `order` are as Requirement 17 lists. `chekhov-fat-and-thin` is nowhere. Each record's word count equals the `words` column of the research table (parsed from `docs/research/story-candidates.md`), and `shelfFor` gives the research shelf. **Validates: Requirements 17.1 to 17.4, 3.5.**
- **Hashes match**: for every record, the SHA-256 of `text` equals `textHash`. A copy of a record with one letter changed does not. **Validates: Requirements 2.8, 13.2.**
- **Unprintable lists match**: for every record, `unprintableCharacters(text, bodyFont.characters)` equals `unprintable`, and is empty for all 18. **Validates: Requirements 5.2, 5.5.**
- **Facts**: all 18 pass `heldBackReasons` with no reason. A fact with `verified` false, no source, an author who died in 1956 and an edition in 1931 each hold a story back. The Grimm stories have two author Facts (Jacob Grimm 1863, Wilhelm Grimm 1859) and one of them dying in 1956 holds the story back; the Aesop stories have one `ancient` author Fact with no year, and an `ancient` Fact with a year, or without a note, holds the story back. A Poe or Chekhov edition Fact with a source that is not `https://` holds the story back, and `statusReport` says which Fact. **Validates: Requirements 4.1, 4.3, 4.4.**
- **Edition sources**: the Poe edition Fact (1903) and the Chekhov edition Fact (1922) have an `https://` source that is a URL named in `docs/research/story-candidates.md`. **Validates: Requirement 4.3.**
- **Ghost lines**: every record has a one-line `ghostReason` of at most 200 characters. Exactly one story, `poe-shadow-a-parable`, is a ghost story, and `shelvesWithoutGhost` of the 18 is `[1, 3]`. **Validates: Requirements 7.1, 7.2, 7.4.**
- **No screening hit**: `screenText` over each of the 18 with the real list gives no hit outside the exceptions. **Validates: Requirements 6.5, 13.2.**
- **Real records, empty reviews**: `selectStories` over the 18 stored records with `reviews: []` and `rejections: []` passed in as arguments (not the committed ones) gives nothing for `release: true` and 12 stories, four on each shelf, all `awaiting-review`, for `release: false`. This does not change when Tony records reviews or rejections, because the test does not read them. **Validates: Requirements 14.1, 14.2, 17.5.**
- **Release check, real records, empty reviews**: `checkLibrary` over the 18 stored records with empty reviews and rejections and `{ release: true }` names shelves 1, 3 and 5 and exits 1. **Validates: Requirement 13.4.**
- **Local check on the committed data**: `checkLibrary` over the committed records, reviews and rejections with `{ release: false }` exits 0. A review or rejection that Tony records keeps it at 0, and a stale one is a real problem. **Validates: Requirement 13.8.**
- **Release bundle**: the Vite build described under "The release bundle". **Validates: Requirements 18.2, 18.5.**
- **Empty-shelf message**: the text of Requirement 13.4's example, with a fake record, matches exactly. **Validates: Requirements 13.4, 13.7.**
- **Import graph**: the files that `src/index.ts` reaches, followed through their imports, import no `node:` module, no `@tickertape/core`, no `screen.ts`, `printable.ts`, `store.ts`, `status.ts`, `shelves.ts`, `check.ts` or `data/slurs.ts`. **Validates: Requirements 1.5, 6.6.**
- **Source scan**: no file under `story-library/src/` mentions `fetch(`, `Math.random`, `Date.now`, `new Date`, `node:http`, `node:https` or `node:net`. **Validates: Requirements 15.2, 15.3.**
- **Slur list unread**: `checkLibrary` with `reviewedBy` null and `release` true fails with the message of Requirement 6.7. With `release` false it only notices. **Validates: Requirements 6.7, 13.5.**
- **Review script**: with a fake `Io`, `runReview("grimm-mr-korbes")` and the answer `yes` writes one Review with the fake name, the fake date, the record's `textHash`, `ghost` and `ghostReason`. An unknown id prints the nearest ids. A rejected id and a held-back id change nothing. An empty git name changes nothing and prints two numbered steps. **Validates: Requirements 8.3 to 8.7.**
- **Reject script**: with a fake `Io`, a reason writes one Rejection and no change to any record. It prints which reserve moves up, or that the shelf has no reserve. A second rejection of the same id changes nothing. **Validates: Requirements 9.3 to 9.7.**
- **Fetch pieces**: `extractLines` and `makeText` over a small fake Gutenberg file reproduce the Text by hand. A fake `fetch` returns the file; `runFetch` writes the record, refuses over 1,250 words and a missing marker, and refuses to overwrite a changed Text without `--replace`. No test uses the network. **Validates: Requirements 2.3 to 2.9.**
- **Commands**: `statusReport` and `shelfReport` over a small fake data set match expected text. The report says `Shelf 1 (1 minute) has no ghost story.` for the real data. **Validates: Requirements 11.1 to 11.5, 12.1 to 12.5.**
- **Package**: `story-library/package.json` has `exports` for `.`, `@tickertape/core` and `fast-check` as `devDependencies`, and no `dependencies`. `.gitignore` has `story-library/.cache/`. The root `package.json` has the six `stories:*` scripts. **Validates: Requirements 1.1, 2.1, 2.10, 15.5.**

## Error handling

Nothing in `src/index.ts` throws to an app. `loadStories` returns a list. Bad data is a build problem, found by `pnpm test` and `pnpm stories:check`, not at run time.

The scripts return an exit code and print plain messages. Each message says what happened, then what to do, as numbered steps, and names the story or the file. They never print a stack trace for a known cause. An unexpected error prints one line that names the script and the step, and exits with 1.

A write to `reviews.ts`, `rejections.ts` or a story file goes to a temporary file in the same folder and is renamed over the target, so a failed write cannot leave half a file.

## Assumptions and open points

- **The ghost list is short.** One ghost story fits. Shelves 1 and 3 have none. Tony may allow poems (the research lists Poe's ghost poems that fit) or accept that those buttons offer the nearest shelf. This spec does not add poems.
- **Italic marks stay.** The Gutenberg files mark italics with underscores. They are part of the file's text and are printable, so the library keeps them. The Shadow and clerk stories hold 4 and 6 of them. A receipt will show `_word_`. If Tony would rather strip them, that is an edit of the text, so it is his call and a new fetch rule.
- **Verse and indents are joined.** Joining lines would spoil verse. None of the 18 picks holds verse. A later story with verse needs a rule first.
- **`verified` is the agent's claim.** It means the agent read the fact at its source. Tony reads the facts when he reviews, and the research file shows the sources.
- **The slur list is a proposal.** The agent writes it, Tony reads it, and only `--release` insists he has.
- **The edition years are upper bounds for Chekhov and Poe.** The research says so.
- **A reserve that moves up still needs a review.** On Wednesday, a reserve that replaces a rejected story is `awaiting review` until Tony reads it. If it is the only story on its shelf, the release check names that shelf until he does.
- **Sorting is by shelf, then ghost.** Apps that want another order sort for themselves.
- **The apps may need more fields.** `editionYear` is the one addition. If an app needs another field, it asks in its own spec, and this one changes.

## Amendment: dark tales

Made by `.kiro/specs/dark-tales/`. The types `Pick`, `StoryRecord`, `Review` and `Story` carry `mark: Mark` and `markReason: string` where this design says `ghost: boolean` and `ghostReason: string`. `activeStories` sorts by shelf, then `ghost`, `dark`, `neither`, then selection, then `order`. `reviewIsValid` compares `textHash`, `mark` and `markReason`. `SHELF_TARGET` is 10 and `DARK_TARGET` is 4. `statusReport` lists stories in Review_Order (dark tales first, shortest first) and `shelfReport` and `checkLibrary` report shelves with no ghost story or fewer than four dark tales. Properties 7 and 19 of this design are replaced by Properties 1 to 8 of `.kiro/specs/dark-tales/design.md`. The 46 picks and their marks are in that design and in `docs/research/story-candidates.md`.
