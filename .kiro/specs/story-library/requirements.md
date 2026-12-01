# Requirements Document

## Introduction

The story library holds the stories that the Story dispenser and the Morning Paper print. It is the workspace package `@tickertape/story-library`, in `story-library/` at the repository root. It is not an app (`.kiro/steering/structure.md`).

It holds each story's exact text as data, with the facts that show the story is in the public domain and a source for each fact. A story is never trimmed or edited. A text is screened against a slur list that is kept as data, and any hit fails the build. Tony reads every story, and the library records who read it, when, and a hash of the exact text. A story that Tony has not read does not ship. Tony can also reject a story with a reason. Rejected stories stay in the data.

Apps never fetch story text when they run. They import it at build time. The texts come into the repository once, from Project Gutenberg, by a script that finds each story with exact marker lines. The result is committed as data, and a test checks that the stored hash matches the stored text.

Eighteen stories are picked from the research in `docs/research/story-candidates.md`: 12 first choice and 6 reserve, four first choice and two reserve on each of three shelves. The research found only one ghost story that fits any shelf. This spec carries that fact through the commands, so Tony and the apps see it at once.

Conventions used in this document:

- A shelf is a reading time, written as the number of minutes: 1, 3 or 5. A story goes on the shortest shelf it fits (Requirement 3).
- A word is counted by `countWords` (Requirement 3). Nothing else counts words.
- "Tony" is the one reader and reviewer. The library does not know about other people.
- The names `loadStories`, `Story` and `pnpm stories:check --release` are fixed. Two other specs (the Story dispenser and the Morning Paper) use them.
- Messages that a person reads say what happened, then what to do, as numbered steps. They never show raw error text.

## Glossary

- **Library**: the package `@tickertape/story-library`.
- **Story_Record**: the stored data for one story: id, title, author, translator, selection, order, ghost flag and reason, text, text hash, source, facts and unprintable characters.
- **Text**: the exact words of the story after the join step in Requirement 2.5. It never changes after it is stored.
- **Text_Hash**: the lower-case SHA-256 of the Text, written as 64 hex characters.
- **Source**: the Gutenberg ebook number, the URL read, and the two marker lines that begin and end the story in that file.
- **Marker**: `{ line, occurrence }`. `line` is the exact text of a whole line of the Gutenberg file. `occurrence` says which of the identical lines is meant, counting from 1.
- **Fact**: one claim with a source: an author's death year, a translator's death year, or the edition year. A Fact has `value`, `sourceUrl` and `verified`.
- **Selection**: `first` or `reserve`.
- **Shelf_Target**: 4. The number of stories each shelf shows when it can.
- **Review**: Tony's record that he read a story: `{ id, reviewer, date, textHash, ghost, ghostReason }`.
- **Rejection**: Tony's record that a story is left out: `{ id, reviewer, date, reason }`.
- **Held_Back**: a story that cannot ship because of a data problem, with the reasons named (Requirements 4 and 5). It is not rejected and it is not a build failure.
- **Active**: a story that is not rejected, not Held_Back, and either first choice or a reserve that has moved up (Requirement 10).
- **Status**: `reviewed`, `awaiting review`, `rejected`, `reserve` or `held back`. The order of these is in Requirement 11.
- **Local_Build**: a build for development or for Tony to read the stories. **Release_Build**: the build that is published.
- **Slur_List**: the data file of words that fail the build (Requirement 6).

## Requirements

### Requirement 1: The package and its one entry point

**User Story:** As the builder of an app, I want to import the stories with one call at build time, so that the app never fetches a story when it runs and never has to know how review works.

#### Acceptance Criteria

1. THE SYSTEM SHALL provide the workspace package `@tickertape/story-library` in `story-library/`, with an `exports` field that maps `"."` to `./src/index.ts` and `"./release-plugin"` to `./scripts/release-plugin.ts` (Requirement 18), and `@tickertape/core`, `fast-check`, `@types/node` and `vite` as `devDependencies` only, with no `dependencies`.
2. THE SYSTEM SHALL export `loadStories(options: { release: boolean }): Story[]` from `story-library/src/index.ts`.
3. THE SYSTEM SHALL define `Story` with exactly ten fields. Nine are fixed, with the types given: `id: string`, `title: string`, `author: string`, `translator: string | null`, `shelf: 1 | 3 | 5`, `ghost: boolean`, `ghostReason: string`, `text: string` and `status: "reviewed" | "awaiting-review"`. The tenth is `editionYear: number`, because receipts credit the edition year (`.kiro/steering/roadmap.md`, Stage 4). THE SYSTEM SHALL NOT add another field to `Story`.
4. THE SYSTEM SHALL also export the types `Story`, `Shelf` and `LoadOptions`, the constants `SHELVES` (`[1, 3, 5]`), `SHELF_LIMITS` (`{ 1: 250, 3: 750, 5: 1250 }`), `SHELF_MINUTES` (`{ 1: 1, 3: 3, 5: 5 }`) and `SHELF_TARGET` (4), and the functions `countWords` and `shelfFor` (Requirement 3), `selectStories` (Requirement 14.8) and `shelvesWithoutGhost` (Requirement 7.3). THE SYSTEM SHALL export nothing else from `src/index.ts`.
5. THE SYSTEM SHALL keep the modules that `src/index.ts` imports free of `node:` imports, of `@tickertape/core`, of the Slur_List and of any network call, so that an app can bundle it for a browser.
6. THE SYSTEM SHALL NOT change the Text, or any other field, of a story in `loadStories`. WHEN `loadStories` is called twice with the same options, THE SYSTEM SHALL return equal results, and the caller changing a returned object SHALL NOT change the next result.

### Requirement 2: How the texts get into the repository

**User Story:** As Tony, I want each text to come straight from the named edition, once, and to be stored unchanged, so that nobody has to trust a copy-and-paste.

#### Acceptance Criteria

1. THE SYSTEM SHALL provide `pnpm stories:fetch <id>` and `pnpm stories:fetch --all`, wired in the root `package.json`, to `story-library/scripts/fetch.ts`. This is the only code that uses the network, and no test runs it.
2. THE SYSTEM SHALL define the 18 picks in `story-library/src/data/picks.ts`: for each, the id, title, author, translator, selection, order, ghost flag, ghost reason, the Gutenberg ebook number, the URLs to read, the start Marker and end Marker, and the facts. The values SHALL come from `docs/research/story-candidates.md`.
3. WHEN `stories:fetch` runs, THE SYSTEM SHALL read each ebook file once, save it under `story-library/.cache/gutenberg/` (ignored by git), and reuse the saved file on later runs. THE SYSTEM SHALL try the URLs of a pick in order, and move to the next only when a request fails.
4. THE SYSTEM SHALL turn each file into lines: carriage returns are dropped (`\r\n` and `\r` become `\n`) and a leading byte order mark is removed. Then THE SYSTEM SHALL find the line of the start Marker and the line of the end Marker, taking the `occurrence`-th line that equals the Marker's `line` exactly, with no trimming and no case change. The Text is the lines strictly between them.
5. THE SYSTEM SHALL make the Text from those lines in this order, and in no other way: remove each block that begins at a line whose first non-space text is `[Illustration` and ends at the line where the square brackets balance; drop the blank lines at the start and the end; then join each paragraph. A paragraph is a run of non-blank lines. Its lines are trimmed of spaces at both ends and joined with one space, except that no space is put after a line that ends with `—` or `--`, or before a line that begins with `—` or `--`. Paragraphs are joined by one blank line. This is the `makeText` function. It changes no letter, digit, mark of punctuation or word.
6. WHEN a Marker is not found, or is found after the end Marker, THE SYSTEM SHALL write nothing for that story and print a message that names the story, the Marker and what to do.
7. WHEN the Text is longer than 1,250 words, THE SYSTEM SHALL write nothing for that story, and the message SHALL give the count and the limit. A story that is too long is left out and never trimmed.
8. WHEN the Text is made, THE SYSTEM SHALL work out its Text_Hash, the SHA-256 of the Gutenberg file, and the list of characters that the body font cannot print (Requirement 5), and SHALL write the Story_Record as `story-library/src/data/stories/<id>.ts`, a TypeScript module that holds the Text as a string.
9. WHEN `stories:fetch` runs on a story that already has a data file and the new Text_Hash differs from the stored one, THE SYSTEM SHALL NOT overwrite the file unless `--replace` is given, and SHALL say that every Review of this story will lapse if it is replaced.
10. THE SYSTEM SHALL keep the whole of every story's Text in the repository as committed data. THE SYSTEM SHALL NOT commit the Gutenberg files.

### Requirement 3: Words and shelves

**User Story:** As Tony, I want a story to sit on the shortest shelf it fits, counted the same way everywhere, so that the 1, 3 and 5 minute buttons keep their promise.

#### Acceptance Criteria

1. THE SYSTEM SHALL provide `countWords(text: string): number`. It splits the text on any white space, on `—` (U+2014) and on `–` (U+2013), and counts the pieces that contain at least one letter or digit (Unicode `\p{L}` or `\p{N}`).
2. THE SYSTEM SHALL provide `shelfFor(words: number): 1 | 3 | 5 | null`. It SHALL return 1 for 250 words or fewer, 3 for 251 to 750, 5 for 751 to 1,250, and `null` for more than 1,250. Reading speed is 250 words a minute.
3. THE SYSTEM SHALL work out the `shelf` of every story from its Text with `shelfFor(countWords(text))`. THE SYSTEM SHALL NOT store a shelf number in a Story_Record, so a story cannot be on a shelf it does not fit.
4. WHEN a story's Text is over 1,250 words, THE SYSTEM SHALL fail `pnpm stories:check` and `pnpm test` and name the story.
5. THE SYSTEM SHALL use `countWords` for the word counts in the fetch messages, the status and shelf reports, and the tests. The counts for the 18 picks SHALL equal the `words` column of `docs/research/story-candidates.md`.

### Requirement 4: Facts and sources

**User Story:** As Tony, I want every story to carry the facts that make it safe to print, each with a source, so that nothing ships on a guess.

#### Acceptance Criteria

1. THE SYSTEM SHALL store for each story these Facts, each with `sourceUrl` and `verified`: one author Fact for every author of the story (`authors`, at least one; the Grimm tales have two, Jacob Grimm who died in 1863 and Wilhelm Grimm who died in 1859), the translator's death year (none when the story has no translator, as in Poe), and the edition year. An author Fact has the author's `name` and `died`, the death year. THE SYSTEM SHALL also store the edition label, such as `Household Stories, Macmillan, 1886`.
   An author whose dates are ancient and traditional, such as Aesop (6th century BC), has no death year. His Fact has `died` `null`, `ancient` true and a `note` that says so, and still has a source. THE SYSTEM SHALL NOT store an invented year for him. For a story by an ancient author, only the translator's death year and the edition year are tested (Requirement 4.3).
2. THE SYSTEM SHALL store the Gutenberg ebook number, the URL read, and the SHA-256 of the file read, in the Source.
3. THE SYSTEM SHALL treat a story as in the public domain only when: every Fact (every author Fact, the translator Fact and the edition Fact) has a non-empty `sourceUrl` that starts with `https://`; every Fact has `verified` true; every author who has a death year, and the translator, died before 1956; every author Fact without a death year is `ancient` with a non-empty `note`; and the edition year is before 1931. A story whose edition year has no `https://` source, as for any other Fact, is Held_Back and so is left out of the release build, and the shelf report says which Fact. `verified` true means the agent read the fact at its source. Tony does not set it.
4. WHEN a Fact is missing, has no source, is not verified, or fails the test in 4.3, THE SYSTEM SHALL mark the story Held_Back, and name each Fact and the reason.
5. THE SYSTEM SHALL credit, on a Story, the `author`, the `translator` (null when none) and the `editionYear`, and SHALL NOT put the name of the source website in any Story field. The Gutenberg URL stays in the Source for the check script and is not part of a Story.

### Requirement 5: Printable characters

**User Story:** As Tony, I want a story with a character the printer cannot draw to be held back, not quietly changed, so that every word on paper is the author's.

#### Acceptance Criteria

1. THE SYSTEM SHALL work out the unprintable characters of a Text as the characters, other than the line break `\n`, that are not in `bodyFont.characters` from `@tickertape/core`.
2. THE SYSTEM SHALL store that list in the Story_Record (as code points such as `U+00E9`) and SHALL check in a test that the stored list equals the list worked out again from the stored Text.
3. WHEN the list is not empty, THE SYSTEM SHALL mark the story Held_Back with the reason `unprintable-character` and the characters, and SHALL NOT change the Text.
4. THE SYSTEM SHALL NOT replace, remove or substitute any character of a Text to make it printable.
5. FOR the 18 picks, THE SYSTEM SHALL find no unprintable character. The research found none.

### Requirement 6: The slur list and screening

**User Story:** As Tony, I want every text screened against a list of slurs that I have read, with any hit failing the build and the text left alone, so that a story I never read cannot slip a word past me.

#### Acceptance Criteria

1. THE SYSTEM SHALL keep the Slur_List as data in `story-library/src/data/slurs.ts`: `terms` (lower-case words), `reviewedBy` and `reviewedOn` (both `null` until Tony has read the list), and `exceptions`, a list of `{ id, term, reason, approvedBy }`. THE SYSTEM SHALL start with a list that the agent proposes, and SHALL leave `reviewedBy` and `reviewedOn` as `null`.
2. THE SYSTEM SHALL provide `screenText(text, terms)`. It returns every hit as `{ term, line, word }`, where `line` counts from 1 over the lines of the Text split on `\n`. A hit is a whole word that equals a term, ignoring case, after the curly apostrophes `’` and `‘` are read as `'`, and where `_`, `-`, `—` and `–` and white space and punctuation all end a word.
3. THE SYSTEM SHALL return no hit for a term that sits inside a longer word.
4. THE SYSTEM SHALL NOT change the text it screens.
5. WHEN any story has a hit that is not in `exceptions`, THE SYSTEM SHALL fail `pnpm stories:check` and `pnpm test`, name the story, the term and the line, and say that the text has not been changed and Tony decides what to do. A hit that is in `exceptions` SHALL pass, and SHALL be listed in the output of `stories:check`.
6. THE SYSTEM SHALL keep the Slur_List out of every module that `src/index.ts` imports (Requirement 1.5).
7. WHEN `reviewedBy` is `null`, THE SYSTEM SHALL print a notice in `stories:status`, `stories:shelves` and `stories:check` that the slur list has not been read, and SHALL fail `pnpm stories:check --release` with a message that says so and tells Tony to read `story-library/src/data/slurs.ts` and fill in `reviewedBy` and `reviewedOn`.

### Requirement 7: Ghost stories and their reasons

**User Story:** As the Story dispenser, I want each story marked ghost or not, with one line that says why, so that the ghost switch works and Tony can check my judgement.

#### Acceptance Criteria

1. THE SYSTEM SHALL store, for every story, `ghost` (true or false) and `ghostReason`, one non-empty line of at most 200 characters with no line break. This applies to a story that is not a ghost story too.
2. THE SYSTEM SHALL fail `pnpm stories:check` and `pnpm test` for a story whose `ghostReason` is empty, longer than 200 characters, or has a line break.
3. THE SYSTEM SHALL provide a function `shelvesWithoutGhost(stories)` that returns the shelves from 1, 3 and 5 on which no story in the list has `ghost` true.
4. FOR the picks, THE SYSTEM SHALL mark `poe-shadow-a-parable` as a ghost story and the other 17 as not, as the research says. Shelves 1 and 3 therefore have no ghost story, and `stories:status`, `stories:shelves` and `stories:check` SHALL say so (Requirements 11.4, 12.3 and 13.6).
5. THE SYSTEM SHALL carry Tony's confirmation of the ghost line in the Review (Requirement 8.3), so a change to `ghost` or `ghostReason` makes the Review lapse.

### Requirement 8: Reviewing a story

**User Story:** As Tony, I want one command that records that I read a story, tied to the exact text, so that a story I read is not a story that someone edited afterwards.

#### Acceptance Criteria

1. THE SYSTEM SHALL provide `pnpm stories:review <id>`, wired in the root `package.json`, to `story-library/scripts/review.ts`.
2. THE SYSTEM SHALL refuse to run unless standard input is a terminal. WHEN it is not, it SHALL print that this command records Tony's own reading and must be run by Tony in a terminal, change nothing, and exit with code 1.
3. WHEN run in a terminal, THE SYSTEM SHALL print the title, author, shelf, word count, whether it is marked as a ghost story and the one-line reason, and the first 200 characters of the Text, and SHALL ask Tony to type `yes` to confirm that he has read the whole story in the local build and agrees with the ghost line. Any other answer SHALL change nothing and exit with code 1.
4. WHEN Tony confirms, THE SYSTEM SHALL add a Review to `story-library/src/data/reviews.ts` with the reviewer name, the date, the story's current Text_Hash, and the story's current `ghost` and `ghostReason`. A second Review of the same story SHALL replace the first.
5. THE SYSTEM SHALL take the reviewer name from `git config user.name`. WHEN it is empty, THE SYSTEM SHALL change nothing and say, in two numbered steps, how to set it. THE SYSTEM SHALL take the date from the clock as `YYYY-MM-DD` in the local time zone.
6. THE SYSTEM SHALL write `reviews.ts` in one fixed format: sorted by `id`, two-space indent, one Review per object, so that the file's changes in git are only the changed Reviews.
7. WHEN `id` is not a story id, THE SYSTEM SHALL change nothing, and print the nearest ids. WHEN the story is rejected, THE SYSTEM SHALL change nothing and say how to undo the rejection (Requirement 9.6). WHEN the story is Held_Back, THE SYSTEM SHALL change nothing and print the reasons.
8. THE SYSTEM SHALL treat a Review as valid only when its `textHash` equals the story's current Text_Hash and its `ghost` and `ghostReason` equal the story's current values. WHEN any of them differs, THE SYSTEM SHALL treat the story as awaiting review, and `stories:status` SHALL say that the Review lapsed because the text or the ghost line changed.
9. THE SYSTEM SHALL commit the Reviews with the project. A Review is never deleted by a command.

### Requirement 9: Rejecting a story

**User Story:** As Tony, I want to throw a story out with a reason, without losing the record, so that the project shows what was left out and why.

#### Acceptance Criteria

1. THE SYSTEM SHALL provide `pnpm stories:reject <id>`, wired in the root `package.json`, to `story-library/scripts/reject.ts`.
2. THE SYSTEM SHALL refuse to run unless standard input is a terminal, in the same way as Requirement 8.2.
3. WHEN run in a terminal, THE SYSTEM SHALL ask for a one-line reason. THE SYSTEM SHALL accept a reason of 1 to 200 characters after trimming, and ask again, up to three times, for an empty one. After three empty answers, THE SYSTEM SHALL change nothing and exit with code 1.
4. WHEN a reason is given, THE SYSTEM SHALL add a Rejection to `story-library/src/data/rejections.ts`, with the reviewer name, the date and the reason, in the fixed format of Requirement 8.6. THE SYSTEM SHALL NOT delete or change the Story_Record, its Text, or any Review.
5. THE SYSTEM SHALL print which story moves up from the reserve, if any (Requirement 10.2), or that the shelf has no reserve left.
6. THE SYSTEM SHALL provide no command that undoes a rejection. To undo one, Tony removes that object from `rejections.ts` in git, and the message of Requirement 8.7 says so.
7. A story that is already rejected SHALL stay rejected, and a second `stories:reject` of it SHALL change nothing and say so.

### Requirement 10: Which stories are on the shelves

**User Story:** As Tony, I want a rejected story to be replaced by the next reserve, without a new build of the library, so that I can fix a shelf on Wednesday.

#### Acceptance Criteria

1. THE SYSTEM SHALL give each story a `selection` (`first` or `reserve`) and an integer `order` that is unique within its selection and shelf.
2. THE SYSTEM SHALL compute the Active stories of each shelf like this. Take the first-choice stories of the shelf that are not rejected and not Held_Back, in `order`. WHEN there are fewer than `SHELF_TARGET`, add reserve stories of that shelf that are not rejected and not Held_Back, in `order`, until the count is `SHELF_TARGET` or no reserve is left. Reserves that are not needed stay out. THE SYSTEM SHALL NOT use a reserve because a first-choice story is merely awaiting review.
3. THE SYSTEM SHALL do this with one pure function, `activeStories(stories, rejections)`, used by `loadStories`, the reports and the check. Nothing else decides which stories are Active.
4. THE SYSTEM SHALL put Active stories in this order: shelf from 1 to 5, ghost stories first, first choice before reserve, then `order`.
5. WHEN a shelf has fewer than `SHELF_TARGET` Active stories, THE SYSTEM SHALL report the shelf as thin in the status and shelf reports, with the count.

### Requirement 11: The status command

**User Story:** As Tony, I want one list of every story and where it stands, so that I know what to read next.

#### Acceptance Criteria

1. THE SYSTEM SHALL provide `pnpm stories:status`, wired to `story-library/scripts/status.ts`. It SHALL work with no terminal, make no change, and exit with code 0.
2. THE SYSTEM SHALL list every story exactly once with: id, title, shelf, words, selection, ghost yes or no, and Status. THE SYSTEM SHALL give each story one Status, chosen in this order: `rejected` (with the reason and date); then `held back` (with the reasons); then `reserve` (a reserve that is not Active); then `reviewed` (a valid Review, with the reviewer and date); then `awaiting review`.
3. WHEN a Review lapsed, THE SYSTEM SHALL write `awaiting review (review lapsed: text changed)` or `awaiting review (review lapsed: ghost line changed)`.
4. THE SYSTEM SHALL end with the shelf counts, for each of the shelves 1, 3 and 5: how many stories are reviewed, awaiting review, rejected, held back and in reserve. THE SYSTEM SHALL then say in one line each if a shelf has no ghost story among its Active stories, such as `Shelf 1 (1 minute) has no ghost story.`, and if the Slur_List has not been read (Requirement 6.7).
5. THE SYSTEM SHALL make the output a pure function of the data and the list of Reviews and Rejections, so that the same data gives the same text.

### Requirement 12: The shelf report

**User Story:** As Tony, I want to see each shelf as the reader will, with its thin spots, so that I know what the dispenser can print tomorrow morning.

#### Acceptance Criteria

1. THE SYSTEM SHALL provide `pnpm stories:shelves`, wired to `story-library/scripts/shelves.ts`. It SHALL work with no terminal, make no change, and exit with code 0.
2. THE SYSTEM SHALL print, for each of the shelves 1, 3 and 5: the shelf name and word range, the Active count against `SHELF_TARGET`, the count that would ship in the Release_Build (reviewed), the count that shows only in the Local_Build (awaiting review), the counts rejected, held back and in reserve, and the Active ghost stories. THE SYSTEM SHALL also list each Held_Back story with the Facts or characters that hold it back (Requirement 4.4).
3. WHEN a shelf has no Active ghost story, THE SYSTEM SHALL say `no ghost story on this shelf`. WHEN a shelf has no Active story in the Release_Build, THE SYSTEM SHALL say `this shelf would be empty in the release build`.
4. WHEN a shelf is thin (Requirement 10.5), THE SYSTEM SHALL say so with the counts.
5. THE SYSTEM SHALL print the ids that Tony can review next, in the order the Release_Build needs them: stories that are Active and awaiting review, shelf by shelf.

### Requirement 13: The check command

**User Story:** As the publish workflow, I want one command that fails when the library cannot ship, and that names each problem, so that nothing goes live with an empty button.

#### Acceptance Criteria

1. THE SYSTEM SHALL provide `pnpm stories:check`, wired to `story-library/scripts/check.ts`. It SHALL work with no terminal, make no change, and exit with code 0 when the library is sound and 1 when it is not.
2. THE SYSTEM SHALL call the library sound only when: ids are unique; every stored Text_Hash equals the SHA-256 of its stored Text; every Text is at most 1,250 words; every ghost line is valid (Requirement 7.2); there is no screening hit outside `exceptions` (Requirement 6.5); every Review and Rejection names a story that exists; and the stored unprintable list of every story equals the list worked out again. WHEN any of these fails, THE SYSTEM SHALL print one message for each failure that names the story and what to do, and exit with code 1.
3. THE SYSTEM SHALL list Held_Back stories and awaiting stories as notices, and they SHALL NOT make the exit code 1 on their own.
4. WHEN `--release` is given, THE SYSTEM SHALL also work out the stories that `loadStories({ release: true })` would return, and for each shelf in 1, 3 and 5 that would have no story, THE SYSTEM SHALL print a message that names the shelf and its length, such as `Shelf 3 (3 minutes) would be empty in the release build.`, followed by numbered steps that name the Active stories awaiting review on that shelf. THE SYSTEM SHALL then exit with code 1. THE SYSTEM SHALL name every empty shelf, not only the first.
5. WHEN `--release` is given, THE SYSTEM SHALL fail with exit code 1 if the Slur_List has not been read (Requirement 6.7). It SHALL print that failure after the shelf messages.
6. WHEN `--release` is given and a shelf has no ghost story among its Release_Build stories, THE SYSTEM SHALL print a notice that names the shelf. THE SYSTEM SHALL NOT fail for this, because the apps handle it (`.kiro/steering/roadmap.md`, Stage 5).
7. THE SYSTEM SHALL write the shelf messages so that the publish workflow can show them as they are, with no extra text.
8. THE SYSTEM SHALL run the sound-library checks of 13.2 in `pnpm test` as well, so a build that runs `pnpm test` fails on them.

### Requirement 14: What `loadStories` returns

**User Story:** As the Story dispenser and the Morning Paper, I want exactly the stories I may show, marked, so that the local build is useful and the release build is safe.

#### Acceptance Criteria

1. WHEN `loadStories({ release: true })` is called, THE SYSTEM SHALL return the Active stories that have a valid Review, each with `status` `reviewed`.
2. WHEN `loadStories({ release: false })` is called, THE SYSTEM SHALL return the Active stories that have a valid Review, with `status` `reviewed`, and the Active stories that have none, with `status` `awaiting-review`.
3. THE SYSTEM SHALL NEVER return a rejected story, a Held_Back story, or a reserve that is not Active, in either mode.
4. THE SYSTEM SHALL return the stories in the order of Requirement 10.4.
5. THE SYSTEM SHALL return the Text unchanged from the store (Requirement 1.6) and `shelf` from `shelfFor(countWords(text))`.
6. THE SYSTEM SHALL return `ghost` and `ghostReason` as stored. A Story whose Review lapsed because of a changed ghost line SHALL be `awaiting-review`.
7. WHEN a mode has no story for a shelf, THE SYSTEM SHALL still return the stories of the other shelves, and SHALL NOT throw. The apps decide what an empty shelf says. The check command is what fails the publish (Requirement 13.4).
8. THE SYSTEM SHALL export a second function, `selectStories(data: { records: readonly StoryRecord[]; reviews: readonly Review[]; rejections: readonly Rejection[] }, options: LoadOptions): Story[]`, that does the work of `loadStories` on data passed in, so that tests use fakes. `loadStories` SHALL call it with the stored data.

### Requirement 15: Offline, repeatable and honest

**User Story:** As someone who runs the tests on any machine, I want no network and the same answer every time.

#### Acceptance Criteria

1. THE SYSTEM SHALL run all of its tests with no network, no browser and no terminal prompt, in Node. THE SYSTEM SHALL pass the clock, the name and the input in as arguments, so that the review and reject scripts are tested with fakes.
2. THE SYSTEM SHALL use no randomness, and no clock except the date in a Review or Rejection, which the script passes in.
3. THE SYSTEM SHALL have no code under `story-library/src/` that calls `fetch`, opens a socket, or imports `node:http`, `node:https` or `node:net`. A test SHALL scan for this.
4. THE SYSTEM SHALL keep the network code in `story-library/scripts/fetch.ts` only.
5. THE SYSTEM SHALL add no runtime dependency.
6. THE SYSTEM SHALL write a stage record at the end of the build (Requirement 16).

### Requirement 16: Stage record

**User Story:** As Tony, I want one short record of what this stage did, so that the write-up has the facts.

#### Acceptance Criteria

1. WHEN every other task is done, THE SYSTEM SHALL add `records/<date>-story-library.md` in the shape of the other files in `records/`: result, test counts before and after, what was built, the task and commit table, what the property tests caught, what surprised the builder, anything cut and why, and the shelf and ghost counts from `pnpm stories:shelves`.
2. THE SYSTEM SHALL state only what was measured, and label anything else as an estimate.

### Requirement 17: The 18 picks

**User Story:** As Tony, I want the first 18 stories in the library from the start, so that the dispenser has stories on Wednesday morning.

#### Acceptance Criteria

1. THE SYSTEM SHALL ship these 12 first-choice stories, four on each shelf, in this `order` on each shelf. Shelf 1: `aesop-the-old-man-and-death`, `aesop-the-wolf-in-sheeps-clothing`, `aesop-the-ass-in-the-lions-skin`, `aesop-the-dog-and-the-shadow`. Shelf 3: `grimm-mr-korbes`, `grimm-the-death-of-the-hen`, `andersen-the-dumb-book`, `chekhov-joy`. Shelf 5: `poe-shadow-a-parable`, `grimm-the-wolf-and-the-seven-little-goats`, `chekhov-the-death-of-a-government-clerk`, `andersen-a-leaf-from-the-sky`.
2. THE SYSTEM SHALL ship these six reserves, in this `order`. Shelf 1: `aesop-the-lark-burying-her-father`, `aesop-the-lamp`. Shelf 3: `grimm-the-mouse-the-bird-and-the-sausage`, `andersen-in-a-thousand-years`. Shelf 5: `grimm-the-elves`, `grimm-mother-hulda`.
3. THE SYSTEM SHALL NOT include `chekhov-fat-and-thin`, in the data or in any report.
4. THE SYSTEM SHALL put each of the 18 on the shelf the research gives, and a test SHALL check that `shelfFor(countWords(text))` equals that shelf and the word count equals the research table.
5. THE SYSTEM SHALL start all 18 with no Review and no Rejection. Tony reads them. The spec, the build and the agents never run `stories:review` or `stories:reject`.
6. WHEN a story in these lists differs from `docs/research/story-candidates.md`, THE SYSTEM SHALL follow the research file, and the stage record SHALL say what differed.

### Requirement 18: The release bundle holds no unreviewed text

**User Story:** As Tony, I want a story that I have not read to be absent from the published files altogether, so that nobody can find it by opening the page source.

#### Acceptance Criteria

1. THE SYSTEM SHALL provide `storyLibraryRelease(options?: { release?: boolean; data?: SelectData })` in `story-library/scripts/release-plugin.ts`, exported from the package as `@tickertape/story-library/release-plugin`. It is a Vite plugin that works while an app is built. THE SYSTEM SHALL read `options.release` and, when it is not given, `process.env.TICKERTAPE_RELEASE === "1"`. `options.data` is the `{ records, reviews, rejections }` set to filter by, and when it is not given THE SYSTEM SHALL use the stored data. Apps call it with no `data`; tests pass a fake set.
2. WHEN `release` is true, THE SYSTEM SHALL work out the ids of `selectStories(stored data, { release: true })`, and for each module `story-library/src/data/stories/<id>.ts` that is imported while the app is built, SHALL keep the module as it is when its id is in that list, and SHALL replace it with the same record with `text` set to `""` when it is not. A story that is awaiting review, rejected, held back, or a reserve that is not Active is therefore never in the bundle as text.
3. THE SYSTEM SHALL change nothing else: not the other fields of a record, not `reviews.ts`, `rejections.ts` or any file on disk. WHEN `release` is false, THE SYSTEM SHALL change no module.
4. THE SYSTEM SHALL NOT need the apps to filter: `loadStories({ release: true })` keeps its behaviour (Requirement 14.1) and the plugin only removes text that it would never return.
5. THE SYSTEM SHALL prove this with a test that builds a bundle with Vite, in memory, from a small entry that imports `loadStories` from `src/index.ts`. With `release` true, the bundle SHALL hold the text of every story in the release result and of no other story. With `release` false, it SHALL hold the text of every story. The test SHALL be written so that it keeps passing when Tony records reviews and rejections.
6. THE SYSTEM SHALL leave the wiring of the plugin into each app's Vite configuration, and the setting of `TICKERTAPE_RELEASE=1` in the publish workflow, to the specs of the apps and of the site. WHEN an app is built for release without the plugin, `pnpm stories:check --release` cannot see it, so the app specs SHALL test that their configuration lists the plugin.

## Roadmap answers and where they are met

Every answer Tony gave for this stage is in `.kiro/steering/roadmap.md`, under "Stage 4" and "Stage 4, Tony's answers". The Stage 5 answers about the ghost shelf are met in Requirements 7 and 13.

| Roadmap answer | Requirement |
| --- | --- |
| Shelves: up to 250 words for 1 minute, up to 750 for 3, up to 1,250 for 5. A story goes on the shortest shelf it fits | 3.2, 3.3 |
| Public domain: author and translator both died before 1956, edition before 1931 | 4.3, 4.4 |
| Each fact has a source | 4.1, 4.2, 4.3 |
| Stories are never trimmed or edited | 2.5, 2.7, 5.4, 1.6 |
| Screened against a slur list kept as data, and any hit fails the build | 6.1, 6.2, 6.5 |
| Tony reads every story, and the library records who and when | 8.3, 8.4 |
| A story missing any of these does not ship, and the build says which | 4.4, 5.3, 8.8, 13.2, 13.4 |
| Editions: Crane (Grimm), Dulcken (Andersen), Garnett (Chekhov), Townsend (Aesop), Raven Edition (Poe) | 2.2 |
| "Fat and Thin" is left out | 2.2 (the 18 picks leave it out), 17.3 |
| Ghost stories come first, with a switch | 10.4, 7.1 |
| The agent picks the stories after research, with word counts from the named editions | 2.2, 3.5 |
| Say honestly how many fit each shelf and how many are ghost stories; ship what fits if fewer than 12 | 7.4, 12.2, 12.3, 16.1 |
| The list is saved in `docs/research/` | 2.2 (the picks come from it) |
| About 18 stories: 12 first choice and about 6 reserve | 10.1, 2.2 |
| Reserves can be swapped in on Wednesday without a new build | 9.5, 10.2 |
| Unreviewed stories show in local builds, marked "awaiting review", and not in the release build | 14.1, 14.2, 18.2 |
| `pnpm stories:review <id>`: name, date and a hash of the exact text; a changed text lapses the review | 8.1 to 8.8 |
| `pnpm stories:reject <id>`: one-line reason, kept, rejected never deleted, next reserve moves up | 9.1 to 9.7, 10.2 |
| `pnpm stories:status`: every story as reviewed, awaiting review, rejected or reserve, with shelf counts | 11.2, 11.4 |
| The review records are committed with the project | 8.9, 9.4 |
| The agent decides which stories are ghost stories and records why, one line each; Tony confirms the line as part of the review | 7.1, 7.5, 8.3 |
| The shelf report says so if any shelf has no ghost story | 7.4, 11.4, 12.3, 13.6 |
| The release build leaves out every story that is not reviewed; if a shelf would be empty, the publish fails and names the shelf | 14.1, 13.4, 18.2, 18.5 |
| Apps never fetch story text when they run | 1.5, 15.3 |
| Keep only printable font characters; a story with an unprintable character is held back, not changed | 5.1 to 5.4 |
| Receipts credit author, translator and edition year, never the source website | 1.3, 4.5 |
| Public domain test of the research ("Fat and Thin" excluded) | 17.3 |

## Amendment: dark tales

Made by `.kiro/specs/dark-tales/` on the night of 1 December, from Tony's answers in `.kiro/steering/roadmap.md` ("Stage 4, more ghost stories" and "Stage 4 and 5, Dark tales"). Where this section and an earlier requirement disagree, this section wins. Every other requirement stands.

- **Glossary.** `Shelf_Target` is 10. `Review` is `{ id, reviewer, date, textHash, mark, markReason }`. `Story_Record` and `Story` hold `mark` (`ghost`, `dark` or `neither`) and `markReason` in the place of the ghost flag and reason. A Dark_Tale is a story marked `ghost` or `dark`. `DARK_TARGET` is 4.
- **Requirement 1.3 and 1.4.** `Story` has the fields `mark: "ghost" | "dark" | "neither"` and `markReason: string` in the place of `ghost` and `ghostReason`. The public exports add `Mark`, `DARK_TARGET`, `isDark` and `shelvesThinOnDark`. `SHELF_TARGET` is 10. (Dark-tales Requirements 1.2, 3.1 to 3.4.)
- **Requirement 7 (Ghost stories and their reasons) becomes "Marks and their reasons".** Every story stores `mark` and `markReason`, one non-empty line of at most 200 characters with no line break, also for a story marked `neither`. `pnpm stories:check` and `pnpm test` fail for a bad mark or reason. `shelvesWithoutGhost` takes items `{ shelf, mark }` and returns the shelves with no `ghost` item. Criterion 7.4 (only Poe is a ghost story) is replaced: the marks are in `docs/research/story-candidates.md`. Criterion 7.5 reads: a change to `mark` or `markReason` makes the Review lapse. (Dark-tales Requirements 1 and 2.)
- **Requirement 8.3, 8.4, 8.8.** The review command prints `Mark: ghost`, `Mark: dark` or `Mark: neither` with the reason, and asks Tony to confirm that he agrees with the mark. The Review stores `mark` and `markReason`. A Review is valid only when `textHash`, `mark` and `markReason` match the story. A lapse for the mark is written `awaiting review (review lapsed: mark changed)`. (Dark-tales Requirement 2.)
- **Requirement 10.1 and 10.2.** With `SHELF_TARGET` 10, a shelf with ten eligible first-choice stories shows only those ten.
- **Requirement 10.4.** Active stories are ordered by shelf, then `ghost` before `dark` before `neither`, then first choice before reserve, then `order`. (Dark-tales Requirement 4.1.)
- **Requirement 10.5.** A shelf is thin when it has fewer than ten Active stories.
- **Requirement 11.2 to 11.4 (status).** Each line says `mark ghost`, `mark dark` or `mark neither`. Stories are listed in Review_Order: dark tales first, shortest first, then by id. The notices say which shelves have no ghost story and which have fewer than four dark tales. (Dark-tales Requirements 4.2, 4.3, 5.2.)
- **Requirement 12.2 and 12.3 (shelf report).** Per shelf: the ghost stories, the Dark_Tale count against four, and `Thin on dark tales`. "Review next" is in Review_Order. (Dark-tales Requirements 4.4, 5.1.)
- **Requirement 13.6 (check).** With `--release`, notices for a shelf with no ghost story and for a shelf with fewer than four dark tales. They never fail the check.
- **Requirement 14.6.** `Story` returns `mark` and `markReason` as stored.
- **Requirement 17 (the 18 picks) becomes the first 18 of 44 picks.** The 18 stay in the library and are marked. Ten stories per shelf are first choice, 30 in all, and the rest are reserve. The list is in the design of `dark-tales`. (Dark-tales Requirement 9.)
