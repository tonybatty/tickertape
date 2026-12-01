# Implementation Plan: Story Library

## Overview

All code goes in `story-library/` (TypeScript): the public part in `story-library/src/`, the commands in `story-library/scripts/` and `story-library/src/commands/`, the data in `story-library/src/data/`, and tests in `story-library/test/`. The package is `@tickertape/story-library`. The spec changes three existing files only: the root `package.json` (six `stories:*` scripts, task 1), `.gitignore` (one line, task 1) and `kit/core/package.json` (an `exports` line, only if it is still missing, task 1). Nothing in `kit/core/src` changes.

It reads `bodyFont` from `@tickertape/core` (in `kit/core/src/raster/fonts/faces.ts`, exported through `kit/core/src/raster/index.ts`). It adds no kit function. It uses the facts, markers, ids and ghost lines from `docs/research/story-candidates.md`, which was written with this spec.

Order of work: the package, then the pure parts one at a time (words, text, facts and printable characters, screening, selection, stores, the status report, the shelf report, the check, the review command, the reject command, the fetch command), then the 18 stories and their data, the release filter, the public exports, the stage record and the final check.

Tests use vitest and fast-check, with at least 100 runs per property and a `// Feature: story-library, Property N: ...` tag on each. A test that is named after its property says so in its name. Keep generated texts short, at most 60 words, so 100 runs stay fast.

Every test task is required. Within each task the test sub-tasks come first. Nothing is marked optional. Tests never use the network, a terminal or the real clock.

Run `pnpm test` from the repo root for every checkpoint. As `.kiro/steering/specs.md` says, a task is done only when the full test command passes. No task ends with a red suite, so a test task and the code it checks are in the same wave, or the code is in an earlier one.

Never run `pnpm stories:review` or `pnpm stories:reject`, in a task, a test or a check. They record Tony's own reading. Run `pnpm stories:fetch` only in task 15.3, and nowhere else.

Tests that read the committed `reviews.ts` or `rejections.ts` must keep passing after Tony records reviews and rejections. Tests of what is chosen, shown or checked use fakes, or pass `reviews: []` and `rejections: []` in as arguments. The only tests that read the committed review files check things no review can change (task 8.1, task 15.1).

Tasks that share a wave never edit the same file. Each fake lives in its own file under `story-library/test/fakes/`.

## Tasks

- [x] 1. Set up the package
  - [x] 1.1 Write the tests
    - File: `story-library/test/package.unit.test.ts`: `story-library/package.json` has `name` `@tickertape/story-library`, `exports` with `"."` set to `./src/index.ts` and `"./release-plugin"` set to `./scripts/release-plugin.ts`, `@tickertape/core`, `fast-check`, `@types/node` and `vite` under `devDependencies`, and no `dependencies`; the root `package.json` has the six scripts `stories:fetch`, `stories:review`, `stories:reject`, `stories:status`, `stories:shelves` and `stories:check`, each of the form `node --import ./kit/core/scripts/register.mjs story-library/scripts/<name>.ts`; `.gitignore` has the line `story-library/.cache/`; `kit/core/package.json` has `exports` with `"."` set to `./src/index.ts`; and `import { bodyFont } from "@tickertape/core"` resolves and `bodyFont.characters` has the character `é`
    - _Requirements: 1.1, 2.1, 2.10, 15.5, 18.1_

  - [x] 1.2 Add the package files and scripts
    - In `kit/core/package.json`, add `"exports": { ".": "./src/index.ts" }` only if there is no `exports` field yet, and change nothing else in `kit/core`. The browser-printing spec adds the same line. If it is already there, leave it
    - In `story-library/package.json`, add `exports` (`"."` and `"./release-plugin"`), and `devDependencies` for `@tickertape/core` as `workspace:*`, `fast-check` at the version `kit/core/package.json` uses, `@types/node` at the version `kit/core/package.json` uses, and `vite` at the version that `vitest` already pulls in (5.4.21 in `pnpm-lock.yaml`). Add no `dependencies`
    - In `story-library/tsconfig.json`, add `"scripts"` to `include`
    - Add the six scripts to the root `package.json`, after `sample:raster`, and the line `story-library/.cache/` to `.gitignore` under the "Generated output" heading
    - Run `pnpm install` and commit the updated `pnpm-lock.yaml`. If the install fails, stop and say why
    - _Requirements: 1.1, 2.1, 2.10, 15.5, 18.1_

- [x] 2. Words and shelves
  - [x] 2.1 Write the tests
    - File: `story-library/test/words.property.test.ts`: for random token lists (tokens of letters and digits, and some tokens of only punctuation) joined by random separators from space, newline, tab, `—` and `–`, `countWords` equals the number of tokens with a letter or digit. **Property 1: Words are counted by the one rule. Validates: Requirements 3.1, 3.5**
    - File: `story-library/test/shelves.property.test.ts`: for any whole number from 0 to 3000, `shelfFor` is the smallest shelf whose limit is at least `n` and `null` over 1,250; and it never goes down as `n` goes up. **Property 2: A story sits on the shortest shelf it fits. Validates: Requirements 3.2, 3.3**
    - File: `story-library/test/words.unit.test.ts`: `countWords("stylus-of-iron")` is 1; `countWords("it—and he")` is 3; `countWords("")` is 0; `countWords("— — —")` is 0; accented letters and digits count; the boundaries `shelfFor(250)` 1, `shelfFor(251)` 3, `shelfFor(750)` 3, `shelfFor(751)` 5, `shelfFor(1250)` 5, `shelfFor(1251)` null; `SHELF_TARGET` is 4
    - _Requirements: 3.1, 3.2, 3.3, 3.5, 1.4_

  - [x] 2.2 Write the types and the word functions
    - Create `story-library/src/types.ts` with every type in the design (`Shelf`, `Marker`, `Fact`, `Facts`, `Source`, `Pick`, `StoryRecord`, `Review`, `Rejection`, `Story`, `LoadOptions`), and `story-library/src/words.ts` with `SHELVES`, `SHELF_LIMITS`, `SHELF_MINUTES`, `SHELF_TARGET`, `countWords` and `shelfFor`, as in the design
    - Use no randomness and no clock
    - _Requirements: 1.3, 1.4, 3.1, 3.2, 3.3_

- [x] 3. Getting the text out of a file
  - [x] 3.1 Write the tests
    - File: `story-library/test/makeText.property.test.ts`: for random lines of words and blank lines with no illustration block, the characters of `makeText(lines)` with white space removed equal the characters of the lines with white space removed, and `countWords` of the two agree. **Property 3: The joined text keeps every character and every word. Validates: Requirements 2.5, 5.4**
    - Same file: with random illustration blocks of one to four lines (opening with `[Illustration`, with balanced or nested square brackets, closing on the first balanced line) inserted between paragraphs, the result equals the result without them. **Property 4: Illustration blocks leave and nothing else does. Validates: Requirement 2.5**
    - Same file: `makeText(makeText(lines).split("\n"))` equals `makeText(lines)`. **Property 5: Joining is idempotent. Validates: Requirement 2.5**
    - File: `story-library/test/extractLines.property.test.ts`: for random lines with repeats, and two marker positions in order, `extractLines` returns exactly the lines strictly between the `occurrence`-th matches, unchanged; and a missing marker, an `occurrence` that is too high, or an end that is not after the start returns a failure whose message names the marker. Include carriage returns and a leading byte order mark in the file text. **Property 6: Extraction returns exactly the lines between the markers. Validates: Requirements 2.4, 2.6**
    - File: `story-library/test/text.unit.test.ts`: a small fake file in the shape of Poe's (every line indented six spaces, an epigraph with a right-hand attribution line) joins to the paragraphs you work out by hand; a line that ends in `—` is joined with no space, and one that ends in `--` too; a line that starts with `--` is joined with no space; the line `THE RAVEN` that appears twice is found by `occurrence` 1 and 2; trailing spaces on a marker line make it not match; the `[Illustration: ...]` two-line block of a Grimm file goes
    - _Requirements: 2.4, 2.5, 2.6_

  - [x] 3.2 Write `extractLines` and `makeText`
    - Create `story-library/src/text.ts` with `extractLines` and `makeText`, as in the design. `Marker` is defined in `story-library/src/types.ts` by task 2.2, which is in an earlier wave They import nothing from `node:`
    - _Requirements: 2.4, 2.5, 2.6_

- [x] 4. Facts and printable characters
  - [x] 4.1 Write the tests
    - File: `story-library/test/printable.property.test.ts`: for random texts from a mix of ASCII, accented letters, symbols and a set of characters outside a small fake font, `unprintableCharacters(text, font)` is exactly the sorted unique code points (`U+XXXX`, four or more hex digits, upper case) of the characters that are not in the font and are not `\n`; and the text is equal before and after. **Property 16: An unprintable character holds a story back and leaves the text alone. Validates: Requirements 5.1, 5.3, 5.4**
    - File: `story-library/test/held.property.test.ts`: for random facts built from a sound record (a record built inline in this test file by a local helper, since `fakeRecord` does not exist until task 6.1) by breaking zero or more conditions, `heldBackReasons` is empty exactly when no condition is broken, and each broken one gives a reason that names the fact (`authorDied`, `translatorDied`, `editionYear`) or the kind `unprintable-character`. The conditions are: a missing fact, no author Fact at all, an empty or non-`https://` source on any Fact (author, translator or edition), `verified` false, an author or translator death year of 1956 or later, an `ancient` author with a year or without a note, an author without `ancient` and without a year, an edition year of 1931 or later, a translator name without a translator fact, a translator fact without a translator name, and a non-empty `unprintable` list. **Property 17: A story ships only with every fact sourced and old enough. Validates: Requirements 4.1, 4.3, 4.4**
    - File: `story-library/test/held.unit.test.ts` (it builds its records inline too, with the same kind of local helper, and does not import `fakeRecord`): an `ancient` author Fact (Aesop: `died` `null`, `ancient` true, a note) passes when the translator and edition pass; the same Fact with `died` `-564` fails with `ancient-inconsistent`; two author Facts (Jacob Grimm 1863, Wilhelm Grimm 1859) pass, and the same two with Wilhelm at 1956 fail with a reason that names `Wilhelm Grimm`; a death year of 1955 passes and 1956 fails; an edition year of 1930 passes and 1931 fails; an edition Fact with a source that does not start with `https://` fails with `no-source` on `editionYear`; one record with three broken facts returns three reasons
    - _Requirements: 4.1, 4.3, 4.4, 5.1, 5.2, 5.3, 5.4_

  - [x] 4.2 Write `held.ts` and `printable.ts`
    - Create `story-library/src/printable.ts` with `unprintableCharacters`, and `story-library/src/held.ts` with `HeldBackReason` and `heldBackReasons`, as in the design. Neither imports `node:` or `@tickertape/core`: the font is an argument
    - _Requirements: 4.3, 4.4, 5.1, 5.2, 5.3, 5.4_

- [x] 5. Screening
  - [x] 5.1 Write the tests
    - File: `story-library/test/screen.property.test.ts`: for random lines of ordinary words, and a random term (lower-case letters, two to eight long) put into the text as a whole word, in random case, with any of space, `_`, `-`, `—`, `–`, a comma, a full stop or a quote around it, `screenText` returns a hit with the right `line` and `term`; with the term set inside a longer word of letters, no hit is returned; and the text is equal before and after. A curly apostrophe in the text is read as a straight one. **Property 15: Screening finds whole words and changes nothing. Validates: Requirements 6.2, 6.3, 6.4**
    - File: `story-library/test/screen.unit.test.ts`: a fake term `zzorp` matches `Zzorp`, `_zzorp_` and `zzorp—and`; does not match `zzorps` or `azzorp`; a list entry `zzorp's` matches `zzorp’s`; the `line` of a hit on the third line is 3
    - File: `story-library/test/slurs.unit.test.ts`: `SLUR_LIST` has `terms` that are all lower case with no duplicates, a `reviewedBy` of `null` and a `reviewedOn` of `null`, and an empty `exceptions`
    - _Requirements: 6.1, 6.2, 6.3, 6.4_

  - [x] 5.2 Write `screen.ts` and the starting slur list
    - Create `story-library/src/screen.ts` with `Hit` and `screenText`, as in the design
    - Create `story-library/src/data/slurs.ts` with `SLUR_LIST`. The file starts with a comment that tells Tony what to do: read the terms, add or remove any, then fill in `reviewedBy` and `reviewedOn`. Propose the starting terms: lower-case English words in common use as slurs, with their plurals and possessives as separate entries. Do not copy the list anywhere else, and do not put it in a test name, a commit message or a record. Leave `reviewedBy` and `reviewedOn` as `null`
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.6_

- [x] 6. Choosing the stories
  - [x] 6.1 Write the tests
    - Create `story-library/test/arbitraries.ts` (`recordArbitrary`, `dataArbitrary`, which makes records, reviews and rejections, some valid, some lapsed, some for unknown ids) and `story-library/test/fakes/records.ts` (`fakeRecord(overrides)`, which makes a sound record with a fake hash of its text, one `authors` Fact and a source for every Fact). Records in these helpers use short texts, shelves worked out from the texts by padding, and unique ids. No other task edits these two files
    - File: `story-library/test/review.property.test.ts`: for any record and a Review made from it, `reviewIsValid` is true; changing one character of the text (with the hash recomputed), the `ghost` flag or the `ghostReason` makes it false; a Review with another record's hash is false. **Property 7: A review is tied to the exact text and the ghost line. Validates: Requirements 7.5, 8.4, 8.8**
    - File: `story-library/test/select.property.test.ts`: for random data, every story returned with `release: true` is Active, has a valid Review, is not rejected, is not held back, and has `status` `reviewed` (**Property 8: The release build holds only reviewed, active stories. Validates: Requirements 14.1, 14.3**); every story of the release result is in the local result with equal fields, and every other story of the local result is `awaiting-review` with no valid Review (**Property 9: The local build shows the same stories, marked. Validates: Requirements 14.2, 14.5, 14.6**); the sort order is shelf, then ghost first, then first choice before reserve, then `order`, two calls give equal results, and changing a returned story does not change the next result (**Property 18: Output is in the same order every time. Validates: Requirements 10.4, 14.4, 1.6**)
    - File: `story-library/test/active.property.test.ts`: for random records and rejections, on each shelf the Active list is the eligible first-choice stories in `order`, then as many eligible reserves in `order` as are needed to reach `SHELF_TARGET`; an eligible first-choice story is always Active; no reserve is Active while the shelf has `SHELF_TARGET` eligible first-choice stories; being unreviewed never promotes a reserve (**Property 10: A reserve moves up only when it is needed. Validates: Requirements 10.2, 10.3, 9.5**); adding a Rejection leaves the record list and every record unchanged and removes that story from every result (**Property 11: A rejection loses nothing. Validates: Requirements 9.4, 9.7, 14.3**)
    - File: `story-library/test/ghost.property.test.ts`: for random lists of stories, `shelvesWithoutGhost` is exactly the shelves of 1, 3 and 5 that have no story with `ghost` true. **Property 19: The ghost report is honest. Validates: Requirements 7.3, 11.4, 12.3**
    - File: `story-library/test/select.unit.test.ts`: with 4 first choice and 2 reserve on a shelf, rejecting the second first choice puts the first reserve on the shelf; rejecting two puts both; rejecting a third leaves 3 and says nothing more; a first choice that is held back is replaced; a reserve with a valid Review stays out while 4 first choices are eligible; a Review that lapsed after a text change gives `awaiting-review`; the order of the 12 stories is as Requirement 10.4 says, with the ghost story first on its shelf
    - _Requirements: 7.3, 7.5, 8.8, 9.4, 9.5, 9.7, 10.1, 10.2, 10.3, 10.4, 14.1 to 14.6, 1.6_

  - [x] 6.2 Write the selection code, `loadStories` and the empty data files
    - Create `story-library/src/select.ts` (`reviewIsValid`, `activeStories`, `selectStories`, `shelvesWithoutGhost`) and `story-library/src/load.ts` (`loadStories`), as in the design. Copy every field into a new object in `selectStories`. Use `shelfFor(countWords(text))` for `shelf`; if it is `null`, leave the story out
    - Create `story-library/src/data/index.ts` with `export const STORIES: readonly StoryRecord[] = [];`, and `story-library/src/data/reviews.ts` and `story-library/src/data/rejections.ts` holding an empty list each, with the header comment of the design. Task 8.2 rewrites the last two in the fixed format. Task 15.3 fills the first
    - _Requirements: 1.2, 1.6, 7.3, 8.8, 9.5, 10.1, 10.2, 10.3, 10.4, 14.1 to 14.8_

- [x] 7. Checkpoint - Ensure all tests pass
  - Check that `story-library/src/` holds `types.ts`, `words.ts`, `text.ts`, `printable.ts`, `held.ts`, `screen.ts`, `select.ts`, `load.ts`, `store.ts` and `data/slurs.ts`, `data/index.ts`, `data/reviews.ts`, `data/rejections.ts`
  - Run `pnpm test`. If any test fails, or a file is missing, stop and say why, naming the failing tests or the missing item. Do not ask the user for input

- [x] 8. Writing the review and rejection files
  - [x] 8.1 Write the tests
    - File: `story-library/test/store.property.test.ts`: for random lists of Reviews or Rejections in any order, with repeated ids, `serialiseReviews` and `serialiseRejections` give the same text for every order, sorted by `id`, with the later of two records for one id replacing the earlier; parsing the text with a small test helper that reads the exported array and writing it again gives the same text; the text ends with one newline. **Property 20: The files that commands write are canonical. Validates: Requirements 8.4, 8.6, 9.4**
    - File: `story-library/test/store.unit.test.ts`: `serialiseReviews([])` and `serialiseRejections([])` equal the expected text written out in the test, character for character (the header comment, the empty array and the final newline); the committed `story-library/src/data/reviews.ts` equals `serialiseReviews(REVIEWS)` of its own exported list, and the same for rejections (a check that the files are canonical, which holds for any number of records and so does not change when Tony records reviews); strings with quotes, a curly apostrophe and a non-ASCII letter are written with `JSON.stringify`; a story file from `serialiseStory` of `fakeRecord()` can be imported by a test and equals the record, and `serialiseStory({ ...fakeRecord(), text: "" })` has no text
    - _Requirements: 8.4, 8.6, 9.4, 2.8_

  - [x] 8.2 Write `store.ts`
    - Create `story-library/src/store.ts` with `serialiseReviews`, `serialiseRejections` and `serialiseStory`, as in the design. `serialiseStory` writes each file as `export const RECORD: StoryRecord = { ... };`, with the keys in the order of the `StoryRecord` type. Rewrite `story-library/src/data/reviews.ts` and `story-library/src/data/rejections.ts` with `serialiseReviews([])` and `serialiseRejections([])`
    - _Requirements: 8.4, 8.6, 9.4, 2.8_

- [x] 9. The status report
  - [x] 9.1 Write the tests
    - File: `story-library/test/status.property.test.ts`: for random data, `statusReport` lists each story once; a rejected story is `rejected` whatever else is true; a held-back story that is not rejected is `held back`; a reserve that is not Active and not rejected and not held back is `reserve`; a story with a valid Review is `reviewed`; every other is `awaiting review`; a lapsed Review says why. **Property 12: Every story has exactly one status, in the order given. Validates: Requirements 11.2, 11.3**
    - File: `story-library/test/status.unit.test.ts`: the status report over a small fake data set (built with `fakeRecord`) matches the expected text exactly, including the shelf counts, `Shelf 1 (1 minute) has no ghost story.`, the line about the unread slur list, and the reasons of a held-back story (the Fact and, for an author, the name); the report is equal on two calls
    - _Requirements: 6.7, 7.4, 11.1 to 11.5, 4.4_

  - [x] 9.2 Write the status report
    - Create `story-library/src/status.ts` (`StatusKind`, `StoryStatus`, `statusOf`, `statusReport`), as in the design. They return text and print nothing
    - Create the thin main `story-library/scripts/status.ts`. It reads the data, calls `statusReport`, prints the text, and exits with 0
    - _Requirements: 11.1, 11.2, 11.3, 11.4, 11.5_

- [x] 10. The shelf report
  - [x] 10.1 Write the tests
    - File: `story-library/test/shelves.unit.test.ts`: the shelf report over a small fake data set matches the expected text exactly, including the Active count against `SHELF_TARGET`, the reviewed and awaiting counts, `no ghost story on this shelf`, `this shelf would be empty in the release build`, the thin-shelf line with the counts, the list of ids Tony can review next in the order the release build needs them, and each held-back story with its reasons; the report is equal on two calls
    - _Requirements: 4.4, 7.4, 10.5, 12.1 to 12.5_

  - [x] 10.2 Write the shelf report
    - Create `story-library/src/shelves.ts` (`shelfReport`), as in the design, using `statusOf` from `status.ts`
    - Create the thin main `story-library/scripts/shelves.ts`
    - _Requirements: 12.1, 12.2, 12.3, 12.4, 12.5_

- [x] 11. The check
  - [x] 11.1 Write the tests
    - File: `story-library/test/check.property.test.ts`: for random data, the shelves named in the `--release` messages of `checkLibrary` are exactly the shelves for which `selectStories(..., { release: true })` is empty, no non-empty shelf is named, and the exit code is 1 when any is named. **Property 13: The check names every empty shelf. Validates: Requirements 13.4, 13.7**
    - Same file: for sound random data and one break out of: a stored hash that is not the hash of the text, a Text over 1,250 words, a `ghostReason` that is empty or has a line break or is over 200 characters, a duplicate id, a Review for an unknown id, a Rejection for an unknown id, a wrong stored unprintable list, a screening hit outside the exceptions, `checkLibrary` gives exit code 1 and a problem that names the story (or the file for an unknown id); held-back and awaiting stories alone give exit code 0 with notices. **Property 14: The check fails for each broken rule and says which. Validates: Requirements 13.2, 13.3, 3.4, 7.2**
    - File: `story-library/test/check.unit.test.ts`: the check text over a small fake data set matches the expected text exactly, including the empty-shelf message of the design with its two numbered steps and the step for a shelf with nothing awaiting review; `checkLibrary` with `release` true and `reviewedBy` null fails with the message of Requirement 6.7, and with `release` false gives only notices; a screening hit that is in `exceptions` passes and is listed; with a fake data set that has an empty shelf and an unread slur list, the shelf messages come before the slur message; the text is equal on two calls
    - _Requirements: 3.4, 6.5, 6.7, 7.2, 13.1 to 13.8_

  - [x] 11.2 Write the check
    - Create `story-library/src/check.ts` (`checkLibrary`, `CheckResult`), as in the design. The check takes the font set and the hash function as arguments
    - Create the thin main `story-library/scripts/check.ts`. It reads the data, calls `checkLibrary` with `bodyFont.characters`, a SHA-256 from `node:crypto` and `process.argv.includes("--release")`, prints the text, and exits with the code
    - _Requirements: 13.1, 13.2, 13.3, 13.4, 13.5, 13.6, 13.7, 13.8_

- [x] 12. The review command
  - [x] 12.1 Write the tests
    - Create `story-library/test/fakes/io.ts` with `fakeIo(options)`: an `Io` with a memory file system, a `data()` that returns `options.data` (records, reviews, rejections and picks, each empty by default), a list of answers, a fake git name and date, a fake `sha256`, a font set, a memory cache and a list of printed lines. No other task edits this file
    - File: `story-library/test/review.command.property.test.ts`: for random ids and answers, `runReview` (with `fakeIo({ data })`) with `isTTY` false returns 1, writes no file and prints the message of Requirement 8.2; with `isTTY` true and an answer that is not exactly `yes` (any case other than `yes` is also refused), it writes no file and returns 1. **Property 21: The commands refuse without a terminal. Validates: Requirements 8.2, 8.3**
    - File: `story-library/test/review.unit.test.ts`: with a fake data set given as `fakeIo({ data })` (records from `fakeRecord`, one of them with id `grimm-mr-korbes`), `runReview(["grimm-mr-korbes"], io)` and the answer `yes` writes one Review in the fixed format with the fake name, the fake date, and the record's `textHash`, `ghost` and `ghostReason`; the printed summary has the title, author, shelf, word count, the ghost line and the first 200 characters of the Text; a second run replaces the first Review; an unknown id prints the nearest ids and writes nothing; a rejected story and a held-back story write nothing and print the way out; an empty git name writes nothing and prints two numbered steps; no other file is written
    - _Requirements: 8.1 to 8.9_

  - [x] 12.2 Write the review command
    - Create `story-library/src/commands/io.ts` (the `Io` interface and `CommandData` with every member of the design: `isTTY`, `ask`, `print`, `gitUserName`, `today`, `readFile`, `writeFile`, `sha256`, `fontCharacters`, `readCache`, `writeCache`, `data`) and `story-library/src/commands/review.ts` (`runReview`). They import nothing from `node:`
    - Create `story-library/scripts/io.ts` (the Node `Io`: `process.stdin.isTTY`, `node:readline/promises` for `ask`, `git config user.name` through `node:child_process`, the local date as `YYYY-MM-DD`, `node:fs` with a temporary file and a rename for `writeFile`, `node:crypto` for `sha256`, `bodyFont.characters` from `@tickertape/core` for `fontCharacters`, and `story-library/.cache/gutenberg/` for the cache, and `data()` returning the real `STORIES`, `REVIEWS`, `REJECTIONS` and `PICKS`) and the thin main `story-library/scripts/review.ts`
    - _Requirements: 8.1 to 8.9, 2.3_

- [x] 13. The reject command
  - [x] 13.1 Write the tests
    - File: `story-library/test/reject.property.test.ts`: for random ids and answers, `runReject` with `isTTY` false returns 1, writes no file and prints the message of Requirement 8.2; with three empty reasons it writes no file and returns 1. **Property 21: The commands refuse without a terminal. Validates: Requirements 9.2, 9.3**
    - File: `story-library/test/reject.unit.test.ts`: with a fake data set given as `fakeIo({ data })`, a reason writes one Rejection with the name, date and reason and nothing else; the reason is trimmed; an empty first answer asks again; a reason over 200 characters asks again; the output says which reserve moves up, or that the shelf has no reserve; a second rejection of the same id writes nothing and says so; the record file is not written. It uses `fakeIo` from `story-library/test/fakes/io.ts`
    - _Requirements: 9.1 to 9.7_

  - [x] 13.2 Write the reject command
    - Create `story-library/src/commands/reject.ts` (`runReject`), using the `Io` of task 12.2 and the data from `io.data()`, and the thin main `story-library/scripts/reject.ts`
    - _Requirements: 9.1 to 9.7_

- [x] 14. The fetch command
  - [x] 14.1 Write the tests
    - Create `story-library/test/fakes/fetch.ts` with `fakeFetch(files)`: a function from URL to text that fails for URLs not in the map. No other task edits this file
    - File: `story-library/test/fetch.unit.test.ts`: with a small fake Gutenberg file and a fake pick passed as `fakeIo({ data: { picks: [fakePick], ... } }).data().picks`, `runFetch(["fake-id"], io, fakeFetch)` writes `story-library/src/data/stories/fake-id.ts` whose record has the Text you work out by hand, its `textHash`, an `unprintable` list, and the file's SHA-256 (from `io.sha256`); the file is saved with `io.writeCache` and a second run reads it with `io.readCache` and calls `fetch` zero times; when the first URL fails the second is tried; when every URL fails nothing is written and the message names the story and the URLs; a missing marker, an end before the start, and a Text over 1,250 words each write nothing and print their message (the last with the count and the limit); a Text with a character that `io.fontCharacters()` lacks is written with that character in `unprintable` and the Text unchanged; an existing file with a different `textHash` is not overwritten without `--replace` and the message says every Review of it will lapse; with `--replace` it is overwritten; `--all` runs every pick
    - No test uses the network
    - _Requirements: 2.1 to 2.10_

  - [x] 14.2 Write the fetch command
    - Create `story-library/src/commands/fetch.ts` (`runFetch(argv, io, fetchText)`) which reads the picks from `io.data().picks` and uses `extractLines`, `makeText`, `countWords`, `shelfFor`, `unprintableCharacters` and `serialiseStory`, and takes the SHA-256, the font set and the cache from `io`, so it has no `node:` import. Create `story-library/scripts/fetch.ts`, the one place that calls Node's `fetch`
    - Create `story-library/src/data/picks.ts` as an empty list for now. Task 15.2 fills it
    - _Requirements: 2.1 to 2.10, 15.4_

- [x] 15. The 18 stories
  - [x] 15.1 Write the tests
    - File: `story-library/test/picks.unit.test.ts`: `PICKS` has 18 entries with the ids, selections and `order` of Requirement 17.1 and 17.2, and no `chekhov-fat-and-thin`; every pick has a non-empty `ghostReason` of at most 200 characters with no line break; exactly one pick, `poe-shadow-a-parable`, has `ghost` true; every pick passes `heldBackReasons` once its text is stored; each pick's start marker, end marker, ebook number and first URL equal the entry of the same id in `docs/research/story-candidates.markers.json` (`start`, `end`, `ebook`, `urlRead`; the JSON key `occ` is the pick's `occurrence`, so the test maps `occ` to `occurrence` before it compares); each Grimm pick has the two author Facts `Jacob Grimm` (1863) and `Wilhelm Grimm` (1859); each Aesop pick has one `ancient` author Fact with `died` `null`; the Poe and Chekhov edition Facts have an `https://` `sourceUrl` that appears in `docs/research/story-candidates.md`
    - File: `story-library/test/stories.unit.test.ts`: `STORIES` has 18 records in the order of Requirement 17; every file in `story-library/src/data/stories/` is in `STORIES` and every pick has a file; every record's non-text fields equal its pick; the SHA-256 of `text` equals `textHash` and a copy with one letter changed does not; the unprintable list worked out again with `bodyFont.characters` equals `unprintable` and is empty; `shelfFor(countWords(text))` and the word count equal the `words` and `shelf` of the research table (parse `docs/research/story-candidates.md`: the "Picks" table); no text has a line that begins or ends with a space, a tab or a carriage return; no text contains `[Illustration`; `screenText` with `SLUR_LIST.terms` gives no hit outside the exceptions; `shelvesWithoutGhost` of the 18 is `[1, 3]`
    - File: `story-library/test/real.unit.test.ts`: these tests must keep passing after Tony records reviews and rejections, so they never read the committed `REVIEWS` or `REJECTIONS` for an exact result. (a) `selectStories({ records: STORIES, reviews: [], rejections: [] }, { release: true })` is empty, and with `{ release: false }` it has 12 stories, four on each shelf, all `awaiting-review`, in the order of Requirement 10.4. (b) `checkLibrary({ records: STORIES, reviews: [], rejections: [] }, SLUR_LIST, { release: true, ... })` exits 1 and names shelves 1, 3 and 5. (c) `checkLibrary` over the committed `STORIES`, `REVIEWS` and `REJECTIONS` with `SLUR_LIST` and `release: false` exits 0 (Requirement 13.8). (d) for the committed data, the release result is a subset of the local result with equal fields, and every story in the release result has `status` `reviewed`. Do not assert how many reviews or rejections there are
    - _Requirements: 2.2, 2.8, 3.5, 4.1, 4.3, 5.2, 5.5, 6.5, 7.1, 7.2, 7.4, 13.8, 14.1, 14.2, 17.1 to 17.6_

  - [x] 15.2 Write the picks
    - Fill `story-library/src/data/picks.ts` with the 18 `Pick` objects, from `docs/research/story-candidates.md` (the "Picks" table for ids, titles, authors, translators, selection, ghost and ghost line; the "Public domain facts" table for facts and their sources; the "Extraction markers" table and `docs/research/story-candidates.markers.json` for the markers, ebook numbers and URLs; copy `occ` to `occurrence`). Set `order` from the lists in Requirement 17. Set every `verified` to `true` only for a fact that the research file gives an `https://` source for. Take each ghost line from the research file and shorten it to at most 200 characters, in one line
    - Authors: each Grimm pick has two author Facts, `Jacob Grimm` (1863) and `Wilhelm Grimm` (1859). Each Aesop pick has one author Fact with `name: "Aesop"`, `died: null`, `ancient: true` and `note: "traditional figure of the 6th century BC; no death year is recorded"`. Store no invented year. Give the Grimm edition Fact the note that the Gutenberg file is the 1963 Dover reprint of the 1886 Macmillan book. Give the Chekhov edition Fact the value 1922, the source `https://en.wikisource.org/wiki/The_Tales_of_Chekhov/Volume_12`, and the note "upper bound; volumes appeared 1916 to 1922". Give the Poe edition Fact the value 1903, the source `https://archive.org/details/worksedgarallan00unkngoog`, and a note that the file has no year and the year is from that record
    - _Requirements: 2.2, 4.1, 4.2, 4.3, 7.1, 17.1, 17.2, 17.3, 17.6_

  - [x] 15.3 Fetch the 18 stories once
    - Run `pnpm stories:fetch --all`. This is the one time the network is used. Check that the output gives, for each pick, the word count and the first 12 characters of the Text_Hash given in `docs/research/story-candidates.md`. If a count or a hash differs, stop and say which story and why. Do not edit a Text to make it match. If no URL can be read for a pick, stop and say which
    - Fill `story-library/src/data/index.ts` with an import of each of the 18 records in the order of Requirement 17 (each file exports `RECORD`), exported as `STORIES`
    - Check with `git status --short` that only `story-library/src/data/stories/*.ts` and `story-library/src/data/index.ts` changed, and that `story-library/.cache/` is not listed
    - Run `pnpm stories:status` and check that it lists 18 stories, 12 awaiting review and 6 in reserve
    - _Requirements: 2.1, 2.3, 2.4, 2.5, 2.8, 2.10, 17.1, 17.2, 17.4, 17.5_

- [x] 16. The release filter
  - [x] 16.1 Write the tests
    - File: `story-library/test/release-plugin.property.test.ts`: for random records and a random `keep` set, `releaseModuleSource(record, keep)` has the record's full `text` when its id is in `keep`; otherwise it has `text` `""`, every other field of the record unchanged, and none of the sentences of the text; `transform` returns `null` for every id when `release` is false, and for any id that is not a story file. **Property 22: The release bundle holds no unreviewed text. Validates: Requirements 18.2, 18.3**
    - File: `story-library/test/release-bundle.unit.test.ts`: build, with `build` from `vite` (`write: false`, `logLevel: "silent"`, `mode: "production"`), a small entry in `$TMPDIR` that imports `loadStories` from `story-library/src/index.ts` and logs it, once with `storyLibraryRelease({ release: true })` and once with `{ release: false }`. Probe: for each stored story, the longest run of at least 40 printable ASCII characters in its Text that has no quote, backslash or line break (fail the test if there is none). With `release: true`, the output holds the probe of every story in `selectStories(stored data, { release: true })` and the probe of no other story. With `release: false`, it holds all 18 probes. Also: `storyLibraryRelease({ release: true, data })` with a fake `data` whose one story has a valid Review keeps that story's text and removes the text of the others. The test reads no exact count of reviews, so it keeps passing after Tony records reviews. No network
    - _Requirements: 18.1, 18.2, 18.3, 18.5_

  - [x] 16.2 Write the release filter
    - Create `story-library/scripts/release-plugin.ts` with `releaseStoryIds`, `releaseModuleSource` and `storyLibraryRelease(options?: { release?: boolean; data?: SelectData })`, as in the design and Requirement 18.1. It imports nothing from `vite`. It uses `selectStories` and `serialiseStory`. Change no other file
    - _Requirements: 18.1, 18.2, 18.3, 18.4_

- [x] 17. Checkpoint - Ensure all tests pass
  - Check that `story-library/src/data/stories/` holds 18 files, that `story-library/src/data/picks.ts` has 18 entries, and that `story-library/scripts/release-plugin.ts` exists. Check that `story-library/src/data/reviews.ts` and `story-library/src/data/rejections.ts` hold no record
  - Run `pnpm test`. Then run `pnpm stories:status`, `pnpm stories:shelves` and `pnpm stories:check`, and check that the first two exit with code 0, the third exits with code 0 and prints notices for 12 stories awaiting review, and `pnpm stories:check --release` exits with code 1 and names shelves 1, 3 and 5. Do not run `stories:review` or `stories:reject`
  - If any test fails, a command gives another exit code, or a file is missing, stop and say why, naming it. Do not ask the user for input

- [x] 18. The public exports
  - [x] 18.1 Write the tests
    - File: `story-library/test/index.unit.test.ts`: `src/index.ts` exports `loadStories`, `selectStories`, `countWords`, `shelfFor`, `shelvesWithoutGhost`, `SHELVES`, `SHELF_LIMITS`, `SHELF_MINUTES`, `SHELF_TARGET` and the types `Story`, `Shelf` and `LoadOptions` (check types with a small file that uses them), and nothing else; `loadStories` is a function of one argument
    - File: `story-library/test/imports.unit.test.ts`: follow the import list of `story-library/src/index.ts` through every file it reaches (read each file and take its `import` and `export ... from` specifiers); the set of files is exactly `index.ts`, `types.ts`, `words.ts`, `held.ts`, `select.ts`, `load.ts`, `data/index.ts`, `data/reviews.ts`, `data/rejections.ts` and the 18 story files; none imports a `node:` module, `vite`, `@tickertape/core`, `screen.ts`, `printable.ts`, `store.ts`, `status.ts`, `shelves.ts`, `check.ts`, `commands/`, `scripts/` or `data/slurs.ts`
    - File: `story-library/test/source-scan.unit.test.ts`: no file under `story-library/src/` mentions `fetch(`, `Math.random`, `Date.now`, `new Date`, `node:http`, `node:https` or `node:net`; and no file under `story-library/src/` imports a `node:` module
    - _Requirements: 1.2, 1.4, 1.5, 6.6, 15.2, 15.3_

  - [x] 18.2 Write `index.ts`
    - Create `story-library/src/index.ts` exporting the names of the test above. Export nothing else. If a test finds a file in the import graph that is not allowed, fix the import, not the test
    - _Requirements: 1.2, 1.3, 1.4, 1.5_

- [x] 19. Write the stage record
  - [x] 19.1 Add the record
    - File: `records/<date>-story-library.md`, with the date the build ends, in the shape of `records/2026-12-01-raster-encoding.md`: result, test counts before and after, what was built, the task and commit table, what each stage's property tests caught, what surprised us, anything cut and why, and the shelf and ghost counts as printed by `pnpm stories:shelves` (copy the output). State where any story differs from `docs/research/story-candidates.md`. State only what was measured, and label anything else as an estimate. Say plainly that no story has been read or reviewed, and that the slur list has not been read
    - _Requirements: 16.1, 16.2_

- [x] 20. Final checkpoint - Ensure all tests pass
  - Check that these exist: `story-library/src/index.ts`, `story-library/src/data/picks.ts`, 18 files in `story-library/src/data/stories/`, `story-library/src/data/slurs.ts`, `story-library/scripts/fetch.ts`, `review.ts`, `reject.ts`, `status.ts`, `shelves.ts`, `check.ts` and `release-plugin.ts`, and the record in `records/`
  - Run `pnpm test`, then `pnpm stories:status`, `pnpm stories:shelves`, `pnpm stories:check` and `pnpm stories:check --release`, and check the exit codes as in task 17. Check that `git status --short` lists no file in `story-library/.cache/` and no file outside `story-library/`, `records/`, the root `package.json`, `pnpm-lock.yaml`, `.gitignore` and `kit/core/package.json`
  - If any test fails, a command fails, or a file is missing, stop and say why, naming it. Do not ask the user for input

## Notes

- Every test task is required, including every property test. Nothing is marked optional
- Test sub-tasks come before the code they check within a task, and share its wave or an earlier one
- Each task names the requirements it covers, for traceability
- Tasks in one wave never edit the same file. Each fake has its own file: `test/fakes/records.ts` (6.1), `test/fakes/io.ts` (12.1) and `test/fakes/fetch.ts` (14.1)
- This spec changes the root `package.json` and `.gitignore`, and adds one `exports` line to `kit/core/package.json` if it is missing. It changes no source file in `kit/core`
- Never edit a story's Text by hand, and never edit a Text to make a test or a count pass. A Text changes only when `pnpm stories:fetch --replace` runs on purpose, and then every Review of it lapses
- Never run `pnpm stories:review` or `pnpm stories:reject`. Only Tony does. Never write to `story-library/src/data/reviews.ts` or `rejections.ts` except through task 8.2's empty files
- Never edit an approved requirement or the design to make a task easier. If a task cannot be done as written, stop and say why
- The Story dispenser and the Morning Paper are not built here. They call `loadStories` and `stories:check --release` by the names in this spec, and each lists `storyLibraryRelease` in its own Vite configuration (Requirement 18.6)

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["1.2"] },
    { "id": 2, "tasks": ["2.1", "3.1", "4.1", "5.1"] },
    { "id": 3, "tasks": ["2.2", "5.2"] },
    { "id": 4, "tasks": ["3.2", "4.2"] },
    { "id": 5, "tasks": ["6.1"] },
    { "id": 6, "tasks": ["6.2", "8.1"] },
    { "id": 7, "tasks": ["8.2"] },
    { "id": 8, "tasks": ["7"] },
    { "id": 9, "tasks": ["9.1", "12.1"] },
    { "id": 10, "tasks": ["9.2", "10.1", "11.1", "12.2", "13.1", "14.1"] },
    { "id": 11, "tasks": ["10.2", "11.2", "13.2", "14.2"] },
    { "id": 12, "tasks": ["15.1"] },
    { "id": 13, "tasks": ["15.2"] },
    { "id": 14, "tasks": ["15.3"] },
    { "id": 15, "tasks": ["16.1", "16.2"] },
    { "id": 16, "tasks": ["17"] },
    { "id": 17, "tasks": ["18.1"] },
    { "id": 18, "tasks": ["18.2"] },
    { "id": 19, "tasks": ["19.1"] },
    { "id": 20, "tasks": ["20"] }
  ]
}
```

## Amendment: dark tales

The tasks of this spec were built first. The follow-up tasks are in `.kiro/specs/dark-tales/tasks.md`: the mark field, the counts and reports, the 28 new stories and the ten per shelf. Tasks 1 to 20 here are not changed or unticked. Where a test of this spec names `ghost`, `ghostReason`, `SHELF_TARGET` as 4 or the 18 picks, the dark-tales build changes it to say what the dark-tales requirements say.
