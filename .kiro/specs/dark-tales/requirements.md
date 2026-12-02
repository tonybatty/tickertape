# Requirements Document

## Introduction

Tony changed the story library on the night of 1 December. The research found one ghost story in the five named editions, which is too few for a ghost story machine. So this spec does five things, all in `story-library/` and in the research under `docs/research/`:

- It replaces the ghost flag with a mark: every story is `ghost`, `dark` or `neither`, with one line that says why. Tony confirms the mark when he reviews the story.
- It adds stories from Ambrose Bierce ("Present at a Hanging and Other Ghost Stories" and "Can Such Things Be?"), Lafcadio Hearn ("Kwaidan") and Saki ("The Open Window"). Each author and edition is checked against the public domain rule, from a source.
- It picks ten stories per shelf, 30 in all, with a mix of fables, fairy tales, comic stories and dark tales, and at least four dark tales on every shelf. First choice and reserve stay.
- It puts the review list in the order Tony reads: dark tales first, shortest first.
- It amends the specs `.kiro/specs/story-library/` and `.kiro/specs/story-dispenser/`. The dispenser is not built yet, so only its spec changes. Its ghost switch becomes the Dark tales switch.

Nothing is reviewed or rejected by this spec. No text is trimmed or edited. No poem is added. Tests never use the network.

Conventions used in this document:

- A dark tale is a story whose mark is `ghost` or `dark`. A ghost story is also a dark tale. This follows the roadmap: "at least four dark tales on every shelf, with ghost stories among them where they exist".
- The mark `ghost` means the dead or a spirit appears, or is said to. The mark `dark` means death, graves, shadows or the uncanny, with no ghost. The mark `neither` is everything else, including a story where someone dies in a comic way. The reason line says which.
- Shelf, Review, Story_Record, Held_Back, Active and Text are as in `.kiro/specs/story-library/requirements.md`. The word count is `countWords` in `story-library/src/words.ts`.
- Public domain means the author and the translator both died before 1956 and the edition came out before 1931 (`.kiro/steering/roadmap.md`, Stage 4). These four editions were written in English, so there is no translator.
- A Review is Tony's record. This spec never runs `pnpm stories:review` or `pnpm stories:reject`.

## Glossary

- **Mark**: The type `"ghost" | "dark" | "neither"`.
- **Mark_Reason**: One non-empty line of at most 200 characters with no line break that says why a story has its Mark.
- **Dark_Tale**: A story whose Mark is `ghost` or `dark`.
- **DARK_TARGET**: 4. The number of Dark_Tales every shelf should hold.
- **Review_Order**: The order in which Tony reads: Dark_Tales before the rest, and within each group the shortest story first (by `countWords`), then by id.
- **Candidate**: A story in a named edition that fits a shelf (up to 1,250 words) and is listed in `docs/research/story-candidates.md`.
- **New_Editions**: Bierce's `Present at a Hanging` (Project Gutenberg 4387) and `Can Such Things Be?` (4366), Hearn's `Kwaidan` (1210) and Saki's `Beasts and Super-Beasts` (269), which holds "The Open Window".

## Requirements

### Requirement 1: Every story has a mark and a reason

**User Story:** As the Story dispenser, I want each story marked ghost, dark or neither with one line that says why, so that the Dark tales switch has a decision to read and Tony can check my judgement.

#### Acceptance Criteria

1. THE SYSTEM SHALL replace the fields `ghost` (a boolean) and `ghostReason` with `mark` (a Mark) and `markReason` (a Mark_Reason) in `Pick`, `StoryRecord`, `Review` and `Story` in `story-library/src/types.ts`, and in every place that reads or writes them. After this change no source file in `story-library/src/`, `story-library/scripts/` or `story-library/test/` SHALL use `ghost` or `ghostReason` as a field name.
2. THE SYSTEM SHALL export the type `Mark` from `story-library/src/index.ts`.
3. THE SYSTEM SHALL fail `pnpm stories:check` and `pnpm test` for a story whose `mark` is not one of the three values, or whose `markReason` is empty, longer than 200 characters or has a line break. The message SHALL name the story and the field.
4. THE SYSTEM SHALL write `mark` and `markReason` in the place of `ghost` and `ghostReason` in each file under `story-library/src/data/stories/`, in `reviews.ts`, and in the same key order the type has. The text and the Text_Hash of every existing story SHALL NOT change.
5. THE SYSTEM SHALL give each of the 18 existing stories a Mark and a Mark_Reason (Requirement 9.1).

### Requirement 2: A review is tied to the mark

**User Story:** As Tony, I want my review to lapse if the mark changes, so that the mark I confirmed is the mark that ships.

#### Acceptance Criteria

1. THE SYSTEM SHALL treat a Review as valid only when its `textHash` equals the story's Text_Hash and its `mark` and `markReason` equal the story's `mark` and `markReason`. THE SYSTEM SHALL compare strings and never hashes of them.
2. WHEN a Review lapsed because `mark` or `markReason` changed, THE SYSTEM SHALL write `awaiting review (review lapsed: mark changed)` in the status. WHEN the text changed, it SHALL write `awaiting review (review lapsed: text changed)`, as before.
3. WHEN `pnpm stories:review <id>` runs, THE SYSTEM SHALL print `Mark: ghost`, `Mark: dark` or `Mark: neither` with the Mark_Reason, and SHALL ask Tony to type `yes` to confirm that he has read the whole story and agrees with the mark. It SHALL store the story's `mark` and `markReason` in the Review.
4. THE SYSTEM SHALL keep every other rule of the review command: it needs a terminal, a git user name and the answer `yes`.

### Requirement 3: Ten per shelf and four dark tales

**User Story:** As Tony, I want ten stories on each shelf and at least four dark tales among them, so that the dispenser has plenty and the dark tales are never missing.

#### Acceptance Criteria

1. THE SYSTEM SHALL set `SHELF_TARGET` to 10 in `story-library/src/words.ts`, and SHALL export `DARK_TARGET` (4) next to it and from `story-library/src/index.ts`.
2. THE SYSTEM SHALL export `isDark(mark)`, which is true for `ghost` and `dark` and false for `neither`.
3. THE SYSTEM SHALL change `shelvesWithoutGhost(stories)` to take items `{ shelf, mark }` and return the shelves from 1, 3 and 5 where no item has mark `ghost`.
4. THE SYSTEM SHALL provide `shelvesThinOnDark(stories)`, which takes items `{ shelf, mark }` and returns the shelves from 1, 3 and 5 where fewer than `DARK_TARGET` items are Dark_Tales.
5. THE SYSTEM SHALL keep the rule of story-library Requirement 10.2: Active stories are the first-choice stories first, and reserves are added only while a shelf has fewer than `SHELF_TARGET`. A shelf with ten eligible first-choice stories therefore shows exactly those ten and no reserve.

### Requirement 4: The order of the shelves and of the reading

**User Story:** As Tony, I want my reading time spent on the stories the judges see first, so that the dark tales are checked before the rest.

#### Acceptance Criteria

1. THE SYSTEM SHALL put Active stories in this order: shelf from 1 to 5, then `ghost` before `dark` before `neither`, then first choice before reserve, then `order`. This replaces story-library Requirement 10.4.
2. THE SYSTEM SHALL provide `reviewOrder(records)`, a pure function that returns every record in Review_Order. Dark_Tales come before the rest. Within each group the story with the fewer words comes first, and equal word counts are ordered by id.
3. THE SYSTEM SHALL list the stories in `pnpm stories:status` in Review_Order, and SHALL name the mark in each line as `mark ghost`, `mark dark` or `mark neither`, where the line used to say `ghost yes` or `ghost no`.
4. THE SYSTEM SHALL list the stories under "Review next" in `pnpm stories:shelves` in Review_Order, limited to Active stories that are awaiting review.

### Requirement 5: The reports are honest about the marks

**User Story:** As Tony, I want the reports to say when a shelf has no ghost story or fewer than four dark tales, so that I know before the dispenser does.

#### Acceptance Criteria

1. THE SYSTEM SHALL print for each shelf in `pnpm stories:shelves`: the ghost stories (or `no ghost story on this shelf`), the Dark_Tale count against `DARK_TARGET`, and `Thin on dark tales: n of 4 wanted` when the count is below `DARK_TARGET`.
2. THE SYSTEM SHALL print in `pnpm stories:status`, after the shelf counts, one line for each shelf that has no ghost story (`Shelf 1 (1 minute) has no ghost story.`) and one line for each shelf with fewer than `DARK_TARGET` Dark_Tales (`Shelf 1 (1 minute) has 3 dark tales, 4 wanted.`).
3. THE SYSTEM SHALL print the same facts as notices in `pnpm stories:check --release`, for the stories in the release build, and SHALL NOT fail for them.
4. THE SYSTEM SHALL count shelf thinness against `SHELF_TARGET` of 10, so a shelf with fewer than ten Active stories is reported as thin.
5. FOR the real data of this build, THE SYSTEM SHALL report that shelf 1 has no ghost story, because the research found none that short (Requirement 7.4).

### Requirement 6: The new editions pass the public domain rule

**User Story:** As Tony, I want each new author and edition checked against the public domain rule from a source, so that nothing ships that should not.

#### Acceptance Criteria

1. THE SYSTEM SHALL record in `docs/research/story-candidates.md`, for each of Ambrose Bierce, Lafcadio Hearn and Saki: the year the author died (Bierce, c. 1914, last seen in 1913 or 1914, with a note that no death date is known; Hearn, 1904; Saki, 1916), the edition and its year (Bierce, `Can Such Things Be?`, Boni and Liveright, 1918, for both Gutenberg files; Hearn, `Kwaidan`, Houghton Mifflin, 1904; Saki, `Beasts and Super-Beasts`, John Lane, 1914), and an `https://` source for each fact.
2. THE SYSTEM SHALL state that there is no translator for these editions, because they were written in English, and SHALL store `translator: null` and `translatorDied: null` for every one of their stories.
3. THE SYSTEM SHALL mark each fact `verified` only after the source was read and the year found there.
4. THE SYSTEM SHALL leave out any author or edition that fails the rule, and SHALL say in the research which one and why. Anything left out SHALL be stored nowhere in `story-library/`.
5. THE SYSTEM SHALL read the texts from the Project Gutenberg files, through the University of Waterloo mirror the first research used, and SHALL record the URL read and the SHA-256 of each file.

### Requirement 7: The research counts the new stories

**User Story:** As Tony, I want the new stories counted the same way and added to the candidates, with honest numbers per shelf, so that I know what the dispenser has.

#### Acceptance Criteria

1. THE SYSTEM SHALL split each New_Edition into its stories at the book's own title lines, count each with `countWords`, and list every story of up to 1,250 words as a Candidate in `docs/research/story-candidates.md`, `.csv` and `.markers.json`. A Candidate is everything between its title line and the next title line, as in the first research.
2. THE SYSTEM SHALL NOT list as Candidates the essays and sketches of Kwaidan (`HI-MAWARI`, `HŌRAI`) or the insect studies, and SHALL say so. THE SYSTEM SHALL add no poem.
3. THE SYSTEM SHALL mark every Candidate, old and new, `ghost`, `dark` or `neither`, with one line that says why. The CSV SHALL have the columns `mark` and `mark_reason` in place of `ghost` and `ghost_reason`.
4. THE SYSTEM SHALL report, per shelf, how many Candidates fit and how many are ghost, dark and neither, and how many are Candidates in each New_Edition. The report SHALL be exact and SHALL say where a count is zero.
5. WHEN the 1 minute shelf has no ghost story, THE SYSTEM SHALL say so in the research and in the stage record, and SHALL list the shortest ghost stories found, with their word counts and shelves, so that Tony can decide what to do.
6. THE SYSTEM SHALL record which stories were left out and why: stories over 1,250 words, essays, and any that failed Requirement 6 or 9.4.

### Requirement 8: The new stories are stored as data

**User Story:** As the Story dispenser, I want the new stories in the library in the same form as the old ones, so that nothing about them is special.

#### Acceptance Criteria

1. THE SYSTEM SHALL add each picked new story to `story-library/src/data/picks.ts` with its markers, facts, sources, Mark and Mark_Reason, and SHALL store its record in `story-library/src/data/stories/<id>.ts` with the exact Text, the Text_Hash, the markers, the Facts and the list of unprintable characters, by running `pnpm stories:fetch`.
2. THE SYSTEM SHALL store each Text exactly as the extraction gives it. No story is trimmed, shortened or edited. A story over 1,250 words is left out.
3. THE SYSTEM SHALL find no unprintable character in any picked story. WHEN there is one, THE SYSTEM SHALL leave the story out and say so in the research. Only stories Tony has reviewed go into the release build. That is the only guard against an offensive word. There is no word list and no screening, so Tony reads every story and leaves out any story with one.
4. THE SYSTEM SHALL list every new story in `story-library/src/data/index.ts` in the order of Requirement 9.
5. THE SYSTEM SHALL keep the saved Gutenberg files for `pnpm stories:fetch` under `story-library/.cache/gutenberg/`, named by ebook number, as the first research did. That folder is not committed. Tests SHALL NOT read it or the network. They SHALL read the committed records and the committed research.

### Requirement 9: Ten per shelf, with the mix

**User Story:** As Tony, I want ten first-choice stories on each shelf with a mix of kinds and at least four dark tales, with reserves kept, so that the dispenser has variety and I can swap on Wednesday without a new build.

#### Acceptance Criteria

1. THE SYSTEM SHALL give each of the 18 existing stories a Mark and a Mark_Reason, as the research says.
2. THE SYSTEM SHALL have exactly ten first-choice stories on each of the shelves 1, 3 and 5, 30 in all, and reserves in addition. A first-choice story of one shelf SHALL NOT count for another.
3. THE SYSTEM SHALL have at least `DARK_TARGET` first-choice Dark_Tales on every shelf.
4. THE SYSTEM SHALL have a ghost story among the first-choice stories of every shelf that has a Candidate ghost story. WHEN a shelf has none, the research and the reports say so.
5. THE SYSTEM SHALL mix kinds on each shelf as far as the Candidates allow: fables, fairy tales, comic stories and dark tales. Shelf 1 can hold only Aesop's fables, and shelf 5 holds no fable, because Aesop has none over 750 words. The research SHALL say this.
6. THE SYSTEM SHALL keep `selection` (`first` or `reserve`) and `order` for each story, with `order` unique within its selection and shelf.
7. THE SYSTEM SHALL have no Review and no Rejection after this build. `reviews.ts` and `rejections.ts` stay empty. Every story is `awaiting review`.
8. THE SYSTEM SHALL NOT include `chekhov-fat-and-thin`, in the data or in any report.
9. THE SYSTEM SHALL put each story on the shelf its word count gives, and a test SHALL check that `shelfFor(countWords(text))` equals that shelf and that the count equals the research table.

### Requirement 10: The amended specs

**User Story:** As the builder of the dispenser, I want the story-library and story-dispenser specs to say what the code now does, so that I build the Dark tales switch and not the ghost switch.

#### Acceptance Criteria

1. THE SYSTEM SHALL add to `.kiro/specs/story-library/requirements.md`, `design.md` and `tasks.md` a section "Amendment: dark tales" that names every requirement this spec replaces (7, 8.3, 8.4, 8.8, 10.1, 10.4, 10.5, 11.2 to 11.4, 12.2, 12.3, 13.6, 14.6, 17 and the glossary entries for `Shelf_Target` and `Review`) and gives the new wording or points to the requirement here. It SHALL NOT change the other requirements of that spec.
2. THE SYSTEM SHALL change `.kiro/specs/story-dispenser/requirements.md`, `design.md` and `tasks.md` so that the Ghost_Switch is the Dark_Switch: labelled `Dark tales`, on by default, saved as `{"darkTales":true}`. With it on, a shelf shows ghost stories first, then dark tales. With it off, every story shows. The dispenser SHALL read `mark` from the library and SHALL NOT decide it.
3. THE SYSTEM SHALL keep the no-dead-button rule in the dispenser spec, with the words changed: with the switch on and no Dark_Tale on the tapped shelf, the Offer is titled `There is no dark tale that short.` and offers the nearest shelf that has a Dark_Tale, or any story from the tapped shelf, one tap each.
4. THE SYSTEM SHALL keep the no-repeat rule, with the Pool changed: with the switch on, the Pool of a shelf is its Dark_Tales, and the Round prints the ghost stories of the Pool before its dark tales; with the switch off, the Pool is every story of the shelf.
5. THE SYSTEM SHALL NOT edit `.kiro/steering/roadmap.md`, `.kiro/steering/unattended.md`, or any `requirements.md` or `design.md` under `.kiro/specs/receipt-document/`.

### Requirement 11: Tests and checks

**User Story:** As Tony, I want the tests to prove the marks, the counts and the data, so that I can trust the library before I read a story.

#### Acceptance Criteria

1. THE SYSTEM SHALL have a property test for each property in the design, each tagged `// Feature: dark-tales, Property N: ...` and run 100 times or more.
2. THE SYSTEM SHALL change the existing story-library tests that name `ghost` or `ghostReason`, or the 18 picks, or the number 4 as `SHELF_TARGET`, so that they say what Requirements 1 to 9 say. THE SYSTEM SHALL NOT weaken a test: a changed test checks the new rule as strictly as the old test checked the old rule.
3. THE SYSTEM SHALL have unit tests on the real data: 30 first-choice stories, ten on each shelf; at least four Dark_Tales among each shelf's first choices; every `markReason` valid; every id unique; every word count equal to the research; every fact held back by no rule; and no Review and no Rejection.
4. THE SYSTEM SHALL use no network and no clock in any test, and no file outside the repository.
5. THE SYSTEM SHALL pass `pnpm test` before every commit.

### Requirement 12: The stage record

**User Story:** As Tony, I want a short record of what this follow-up did and found, so that I can read the honest numbers in one place.

#### Acceptance Criteria

1. WHEN every other task is done, THE SYSTEM SHALL add `records/<date>-dark-tales.md` in the shape of the other files in `records/`: result, test counts before and after, what was built, the task and commit table, the exact count of ghost, dark and neither on each shelf (first choice, and all stories), whether the 1 minute shelf has a ghost story and the shortest ghost stories found if not, what was left out and why, and what Tony must do.
2. THE SYSTEM SHALL state only what was measured, and label anything else as an estimate.

## Roadmap answers and where they are met

Every answer Tony gave for this change is in `.kiro/steering/roadmap.md`, under "Stage 4, more ghost stories" and "Stage 4 and 5, Dark tales".

| Roadmap answer | Requirement |
| --- | --- |
| Add Bierce, "Present at a Hanging and Other Ghost Stories" and "Can Such Things Be?"; Hearn, "Kwaidan"; Saki, "The Open Window" | 6.1, 7.1, 8.1 |
| All written in English, so no translator | 6.2 |
| Each author and edition checked against the public domain rule, from a source; anything that fails is left out | 6.1, 6.3, 6.4, 7.6 |
| Checked for unprintable characters the same way as the others (the word screening was removed by Tony's decision) | 8.3 |
| Counted the same way and added to the candidates | 7.1, 7.4 |
| Goal: at least three ghost stories on every shelf, with reserves; if the 1 minute shelf has none, Tony is told, with the shortest found | 3.4, 5.1, 5.5, 7.5, 9.4, 12.1 |
| No poems for now | 7.2 |
| The switch is called "Dark tales", on by default; on shows ghost stories first, then dark tales; off shows every story | 10.2, 10.4 |
| Each story is marked ghost, dark or neither, with one line saying why | 1.1, 1.3, 9.1 |
| Tony confirms the mark when he reviews the story | 2.1, 2.2, 2.3 |
| Ten stories per shelf, 30 in all, with a mix of fables, fairy tales, comic stories and dark tales | 3.1, 9.2, 9.5 |
| At least four dark tales on every shelf, ghost stories among them where they exist | 3.4, 9.3, 9.4 |
| First choice and reserve marks stay, so Tony can swap without a new build | 3.5, 9.6 |
| Every story stays unreviewed until Tony reads it | 9.7 |
| `pnpm stories:status` lists the review order: dark tales first, shortest first | 4.2, 4.3, 4.4 |
| The shelf report says so if any shelf has no ghost story, or fewer than four dark tales | 5.1, 5.2, 5.3 |
| No dead buttons: with the switch on and no dark tale on the shelf, the button still works, says so, and offers the nearest shelf or any story from this shelf | 10.3 |
| No repeats: a shelf does not print a story twice until all have printed | 10.4 |
| The follow-up also updates the dispenser spec from the ghost switch to the Dark tales switch | 10.2 |
| Stories are never trimmed or edited; unreviewed until Tony reads | 8.2, 8.3, 9.7 |
