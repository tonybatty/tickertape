# Design Document

## Overview

This is a follow-up to the story library, not a new package. It changes one field (`ghost` becomes `mark`), two constants, three report functions and the data, and it adds stories. Everything else in `story-library/` stays as it is.

```
docs/research/story-candidates.md, .csv, .markers.json   (what fits, and every mark)
        |
        v
story-library/src/data/picks.ts    (44 picks: id, mark, markReason, markers, facts)
        |  pnpm stories:fetch --all  (cache of the Gutenberg files, then extractLines + makeText)
        v
story-library/src/data/stories/<id>.ts   (exact text, hash, mark, facts)
        |
        v
activeStories --> selectStories --> loadStories   (Story has mark and markReason)
        |
        +--> statusReport (Review_Order)   shelfReport   checkLibrary
```

## Research

1. **The word count and the markers are the first research's.** `countWords` splits on white space and on em and en dashes and counts the pieces with a letter or a digit. A Candidate is the lines strictly between its own title line and the next title line, run through `makeText`. A throwaway script (`story-library/scripts/research-dark.ts`, not kept) ran `extractLines`, `makeText`, `countWords`, and `unprintableCharacters` over the four new Gutenberg files, so the numbers in the research equal what `pnpm stories:fetch` stores.
2. **Marker lines are exact file lines.** Bierce's `JOHN MORTONSON’S FUNERAL` is the line `JOHN MORTONSON’S FUNERAL {252}` in the file, with the page marker. The first match after the contents is the heading, and the `occurrence` is its position among all equal lines, as `extractLines` counts it. Saki's next title is `THE TREASURE SHIP` with a space. The last Bierce story of each Gutenberg file ends at the file's own `***END OF THE PROJECT GUTENBERG EBOOK ...***` line, as Poe's does.
3. **The two Bierce files share one edition.** Gutenberg 4366 (`Can Such Things Be?`) and 4387 (`Present at a Hanging and Other Ghost Stories`) both say they were transcribed from the 1918 Boni and Liveright edition (page numbers 13 to 315 and 327 to 421 are one book). The year 1918 comes from the Internet Archive record `https://archive.org/details/cansuchthings00bierrich` (date 1918, publisher Boni & Liveright). The Gutenberg 4387 header says "Can Such Things Be?" for its source, so the edition label is the same for both.
4. **Bierce has no death date.** He was last seen in 1913 or 1914 (Wikipedia: "disappeared", `c. 1914`). The rule asks that the author died before 1956. Even a man born in 1842 who was alive in 1914 would have been 114 in 1956, so the fact is stored as `died: 1914`, `verified: true` and a note that says the date is the one usually given and that no death date is known.
5. **The marks are a judgement.** The agent read the opening, the ending and every sentence that names a ghost, an apparition, the dead or a vanishing in each story that fits a shelf, and wrote one line each. Tony confirms each line when he reviews the story (Requirement 2).
6. **Only one story shelf has no ghost story.** No Bierce, Hearn or Saki story fits the 1 minute shelf (the shortest is 370 words). The 1 minute shelf is Aesop's fables only. The research lists the shortest ghost stories, which sit on shelf 3.
7. **Ten per shelf needs 44 records.** The 18 existing records stay and are re-marked. There are 26 new records: 17 from the new editions (Bierce 10, Hearn 6, Saki 1) and 9 from the named editions of the first research (Aesop 8, Grimm 1). Bierce's "Charles Ashmore's Trail" fits shelf 5 but is left out, because its text ends with the footnotes of another story. The exact ids are in the section "The picks" below and in the unit test that checks the real data.

## Components

### Types (`story-library/src/types.ts`)

```ts
export type Mark = "ghost" | "dark" | "neither";
// Pick, StoryRecord, Review and Story: `mark: Mark; markReason: string;` replace `ghost` and `ghostReason`.
```

### Words and constants (`story-library/src/words.ts`)

`SHELF_TARGET = 10`. `DARK_TARGET = 4`. `isDark(mark: Mark): boolean`.

### Select (`story-library/src/select.ts`)

- `reviewIsValid(review, record)` compares `textHash`, `mark` and `markReason`.
- `MARK_RANK = { ghost: 0, dark: 1, neither: 2 }`. `compareActive` orders by shelf, then `MARK_RANK`, then `selection`, then `order`.
- `shelvesWithoutGhost(stories: readonly { shelf: Shelf; mark: Mark }[])` and the new `shelvesThinOnDark(stories)` use `SHELVES.filter`.
- `reviewOrder(records)` sorts a copy: `isDark` first, then `countWords(text)` ascending, then id.

### Status, shelves, check, store, review command, fetch

- `status.ts`: `lapsedNote` returns `review lapsed: mark changed` when the hash matches and the review is invalid. `statusReport` walks `reviewOrder(data.records)`; each line has `mark ghost|dark|neither`. `shelfNotices` adds one line for each shelf from `shelvesThinOnDark`. The thin-shelf line uses `SHELF_TARGET`.
- `shelves.ts`: per shelf, `Ghost stories: ...`, `Dark tales: n of 4` and `Thin on dark tales`. "Review next" uses `reviewOrder`.
- `check.ts`: `recordProblems` checks `mark` is one of three values and `markReason` is one line of 1 to 200 characters. The release notices use `shelvesWithoutGhost` and `shelvesThinOnDark`.
- `store.ts`, `commands/review.ts`, `commands/fetch.ts`: write and read the new field names. The key order in a story file is `selection`, `order`, `mark`, `markReason`, `text`.

### Data

`picks.ts` holds 44 picks. `data/stories/` holds 44 files, written by `pnpm stories:fetch --all`. Existing texts are re-extracted from the cached Gutenberg files and must give the same hash, so `--replace` is never used. `data/index.ts` lists the stories in the order of the research.

## The picks

First choice, ten per shelf, with `order` in this order on each shelf. M is the mark.

- **Shelf 1** (Aesop only): `aesop-the-old-man-and-death` (dark), `aesop-the-dog-and-the-shadow` (dark), `aesop-the-lark-burying-her-father` (dark), `aesop-the-bull-the-lioness-and-the-wild-boar-hunter` (dark), `aesop-the-wasp-and-the-snake` (dark), `aesop-the-boys-and-the-frogs` (dark), `aesop-the-wolf-in-sheeps-clothing`, `aesop-the-ass-in-the-lions-skin`, `aesop-the-lamp`, `aesop-the-shepherds-boy-and-the-wolf` (neither). Reserves: `aesop-the-old-lion` (dark), `aesop-the-sick-kite` (dark), `aesop-the-laborer-and-the-snake` (dark).
- **Shelf 3**: `bierce-present-at-a-hanging`, `bierce-a-cold-greeting`, `hearn-jiu-roku-zakura` (ghost), `hearn-oshidori`, `hearn-mujina`, `grimm-mr-korbes`, `andersen-the-dumb-book` (dark), `chekhov-joy`, `grimm-the-straw-the-coal-and-the-bean`, `aesop-the-town-mouse-and-the-country-mouse` (neither). Reserves: `grimm-the-death-of-the-hen`, `hearn-ubazakura`, `bierce-one-summer-night`, `bierce-an-unfinished-race` (dark), `grimm-the-mouse-the-bird-and-the-sausage`, `andersen-in-a-thousand-years` (neither).
- **Shelf 5**: `poe-shadow-a-parable`, `bierce-a-fruitless-assignment`, `bierce-the-other-lodgers`, `hearn-a-dead-secret`, `bierce-a-wireless-message` (ghost), `bierce-three-and-one-are-one` (dark), `chekhov-the-death-of-a-government-clerk`, `saki-the-open-window`, `andersen-a-leaf-from-the-sky`, `grimm-the-wolf-and-the-seven-little-goats` (neither). Reserves: `bierce-at-old-man-eckerts`, `bierce-a-vine-on-a-house` (dark), `hearn-the-story-of-o-tei` (ghost), `grimm-mother-hulda`, `grimm-the-elves` (neither).

The exact marks and reasons are in the research table, which is the source for `picks.ts`.

## The amended specs

- `story-library`: an "Amendment: dark tales" section at the end of each of its three files, as Requirement 10.1 says.
- `story-dispenser`: edited in place. `Ghost_Switch` becomes `Dark_Switch`, `ghostOnly` becomes `darkTales`, the label is `Dark tales`, and the hint lines are `On: ghost stories first, then dark tales.` and `Off: any story can come out.` `chooseStory(stories, shelf, darkTales, memory, random)` takes a Pool of `isDark(story.mark)` stories when `darkTales` is true. A Round prints the unseen ghost stories of the Pool before its unseen dark tales, then starts again. The Offer reason `no-ghost` becomes `no-dark`, with the title `There is no dark tale that short.`. The stub note says `Ghost story, 5 min`, `Dark tale, 5 min` or `Story, 5 min`.

## Correctness Properties

### Property 1: A mark is always valid

*For any* record, `checkLibrary` reports a problem naming the story and the field exactly when `mark` is not `ghost`, `dark` or `neither`, or `markReason` is empty, has a line break or is over 200 characters.

**Validates: Requirements 1.3**

### Property 2: A review is tied to the text and the mark

*For any* record and its review, the review is valid; changing the text hash, the `mark` or the `markReason` makes it invalid; and the status line for a lapsed review says `text changed` when the hash differs and `mark changed` otherwise.

**Validates: Requirements 2.1, 2.2**

### Property 3: The review command stores the mark

*For any* record with a mark, a confirmed `pnpm stories:review` (with a fake terminal) writes a Review whose `mark` and `markReason` equal the record's, and a refused one writes nothing.

**Validates: Requirements 2.3, 2.4**

### Property 4: Active stories follow the target

*For any* records, rejections and held-back stories, the Active stories of each shelf are the eligible first choices in `order`, plus eligible reserves in `order` only up to `SHELF_TARGET`, and a shelf with `SHELF_TARGET` or more eligible first choices shows no reserve.

**Validates: Requirements 3.1, 3.5**

### Property 5: Active order puts ghost, then dark, then neither

*For any* records, the Active list is ordered by shelf, then ghost before dark before neither, then first choice before reserve, then `order`.

**Validates: Requirements 4.1**

### Property 6: The ghost and dark reports are honest

*For any* list of items `{ shelf, mark }`, `shelvesWithoutGhost` returns exactly the shelves with no `ghost` item, `shelvesThinOnDark` returns exactly the shelves with fewer than four `ghost` or `dark` items, and `isDark` is true exactly for those two marks.

**Validates: Requirements 3.2, 3.3, 3.4**

### Property 7: Review order is dark first, shortest first

*For any* records, `reviewOrder` returns every record once, all Dark_Tales before all others, and within each group the word count never goes down and equal counts are in id order. The input is not changed.

**Validates: Requirements 4.2, 4.3, 4.4**

### Property 8: The reports name every thin shelf

*For any* data, `statusReport` and `shelfReport` contain the line for a shelf exactly when the shelf has no ghost story, or fewer than four Dark_Tales, or fewer than `SHELF_TARGET` Active stories; and `checkLibrary` with `release` gives the same facts as notices and never as problems.

**Validates: Requirements 5.1, 5.2, 5.3, 5.4**

### Property 9: Stored data is unchanged except for the mark

*For each* of the 18 existing records, the text, the hash, the markers and the facts equal those of the first build (the hashes are written in the test from the first research), and only `mark` and `markReason` are new.

**Validates: Requirements 1.4, 8.2**

## Example-based tests on the real data

- `picks.unit.test.ts` and `stories.unit.test.ts`: 44 picks and 44 records; 30 first choice and ten on each shelf; `shelfFor(countWords(text))` equals the pick's shelf; word count and hash equal `story-candidates.markers.json`; every `markReason` valid; no `ghost` field anywhere; the mark count per shelf is the one in the research; at least four Dark_Tales among each shelf's first choices; a ghost story among shelf 3's and shelf 5's; none on shelf 1 and the reports say so; no record held back; no unprintable character; no Review and no Rejection; `chekhov-fat-and-thin` absent.
- `facts.unit.test.ts` (inside `picks.unit.test.ts`): every new pick has `translator: null`, `translatorDied: null`, an `https://` source for each fact, `verified: true`, `editionYear` 1918, 1904 or 1914 as the research says.
- The amended tests of the existing 18-pick, `SHELF_TARGET`, `ghost` and report text.

## Error handling

`pnpm stories:fetch` stops for a story whose markers do not match, whose text is over 1,250 words, or whose stored text differs from the new one without `--replace`. The build says which. A story that fails the font check is left out of `picks.ts`, and the research says why.

Only stories Tony has reviewed go into the release build. That is the only guard against an offensive word. There is no word list and no screening. A new dark tale is awaiting review until Tony runs `pnpm stories:review <id>`, so it ships only after he has read it.

## Decisions and risks

- **`ghost` is removed, not kept beside `mark`.** Two fields that say nearly the same thing would drift. The dispenser, the only other reader, is not built yet, so nothing else breaks.
- **A ghost story is also a dark tale.** The roadmap says "at least four dark tales on every shelf, with ghost stories among them". The count of four includes ghost stories.
- **Comic stories with a death are `neither`.** Chekhov's clerk who dies of a sneeze and Saki's invented ghost story are comic. The reason line says so, and Tony can change the mark at review.
- **Bierce's death date is unknown.** The rule holds under any date, so the fact is stored with a note. The note is the honest part: the source says `c. 1914`.
- **Shelf 5 holds no fable.** Aesop's longest fable of this edition is 394 words. The mix on shelf 5 is dark tales, fairy tales and comic stories.
- **Marks are the agent's judgement.** They are unreviewed until Tony reads each story. The release build leaves out every story he has not reviewed, so a wrong mark cannot reach the public.
