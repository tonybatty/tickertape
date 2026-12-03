# Requirements: Paper extras

## Introduction

Round 3, Part 3 of `records/2026-12-03-round-3-extras.md`. This step adds two sections to the Morning Paper: a riddle with yesterday's answer under it (both editions) and a tarot card of the day (Daily Haunt only). The words come from `apps/brief/src/receipt/extras/riddles.ts` and `cards.ts` (spec `riddle-card-data`). The project writes none of them. The only words written here are the section labels, the credit line and "For amusement only."

The third addition, a "Did you know" line, is **not built**. The request says the Wikipedia feed the paper already downloads carries a "Did you know" list. It does not. The featured feed (`/feed/v1/wikipedia/en/featured/<y>/<m>/<d>`) returns `tfa`, `mostread`, `image`, `onthisday` and, on most days, `news`. It has no `dyk` field, and the saved test copy `apps/brief/test/fixtures/wikipedia-featured-2026-12-01.json` has the keys `news` and `onthisday` only. A section that reads a field that never exists would never print. Tony decides the source (see the record).

## Glossary

- **Pick**: the riddle or card chosen for a date, by day number.
- **Extras**: the Riddle section and the Tarot section.
- **Cut order**: the order in which the length budget removes sections.

## Requirements

### Requirement 1: The riddle

**User story:** A reader who solves the paper's riddle over breakfast wants yesterday's answer printed under today's riddle, as the sudoku does, so that the answer is on paper and not on a phone.

#### Acceptance criteria

1. THE Riddle section SHALL print in both editions, at both paper widths.
2. THE riddle printed for a date SHALL be `RIDDLES[dayNumber(date) mod 25]`, so everyone gets the same riddle on the same day, and every one of the 25 riddles comes up once in 25 days.
3. THE section SHALL print the riddle text word for word from the record, a label, and under it the answer of the riddle picked for the previous date, headed with the words of the sudoku's yesterday heading.
4. THE section SHALL print a credit line naming the book and year of the riddle.
5. IF the serif cannot draw a character of the text, THEN the text SHALL print as kit text, so no word changes.

### Requirement 2: The tarot card

**User story:** A reader of the Daily Haunt wants a card of the day with a short meaning, so that the haunted edition has something to read at night.

#### Acceptance criteria

1. THE Tarot section SHALL print in the Daily Haunt only. IN the Morning Paper it SHALL be left out, with the reason "Only in the Daily Haunt."
2. THE card printed for a date SHALL be `CARDS[dayNumber(date) mod 22]`, and every one of the 22 cards comes up once in 22 days.
3. THE section SHALL print the card's name, its shortened meaning word for word from the record, and one line under it: "From A. E. Waite's Pictorial Key to the Tarot, 1910. For amusement only." WHERE the meaning is shortened (its words are fewer than the full passage), THE line SHALL end with "Abridged."

### Requirement 3: Length and look

**User story:** The paper must stay a short strip, and the existing sections must not change.

#### Acceptance criteria

1. THE Extras SHALL be the first sections the length budget removes: the Tarot, then the Riddle, then the existing order (on this day, moon, story, sudoku). An existing section SHALL print exactly as before when the Extras are removed.
2. WITH a budget of 35 cm, the paper SHALL be at most 35 cm at 80 mm and 58 mm, in both editions, or the Extras are left out and the paper is as long as it was.
3. THE Extras SHALL use the small-cap section label, the serif for text, and the sturdy headline face under 12 dots cap height. Every picture SHALL be at the paper's content width, black dots only, and within the ink limit.
4. THE margins SHALL be those of the fixed paper (spec `fix-centre-paper`).

### Requirement 4: Scope

1. THE spec SHALL NOT add a download. No file under `story-library/src/data/` changes.
2. Tests SHALL NOT use the network.

## Traceability

| Round 3 request | Requirement |
| --- | --- |
| "Did you know" from the feed the paper downloads, no new download | Not built: the feed has no such field. See the Introduction |
| Riddle by date, yesterday's answer under it, both editions, word for word | 1.1 to 1.5 |
| Tarot of the day in the Daily Haunt only, "for amusement only" | 2.1 to 2.3 |
| Never write a riddle or meaning | 1.3, 2.3 |
| New faces, sturdy under 12 dots, margins, ink limit | 3.3, 3.4 |
| Under 35 cm, new sections cut first | 3.1, 3.2 |
