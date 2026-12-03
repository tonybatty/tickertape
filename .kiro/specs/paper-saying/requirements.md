# Requirements: Saying of the day

## Introduction

Tony's second request of round 3: one saying from Benjamin Franklin's "Poor Richard's Almanack" (1733 to 1758) in the everyday Morning Paper, not in the Daily Haunt. The project writes none of them. All 30 are copied word for word from a public domain text, each with its almanac year, page and scan link.

Source: Paul Leicester Ford, "The Prefaces, Proverbs, and Poems of Benjamin Franklin, originally printed in Poor Richard's Almanacs for 1733 to 1758" (Brooklyn, 1889), Internet Archive `prefacesproverbs00fran`. Ford's book sets the sayings out under the almanac year. It is a reprint of the almanacs, not the 1730s printing. Page images of the 1730s almanacs were not used because their text is not machine readable.

Sayings about race, women, servants, drink or the body, and any saying that needs its neighbours to be understood, are not used.

## Glossary

- **Saying record**: one entry in `SAYINGS` (`apps/brief/src/receipt/extras/sayings.ts`).
- **Pick**: the saying for a date.

## Requirements

### Requirement 1: The data

1. THE data SHALL hold 30 saying records with unique ids and unique texts.
2. EACH record SHALL hold the text copied from the book, the almanac year (1733 to 1758), the book, edition, printed page, a link to the scan page, and what the text was checked against.
3. EACH text SHALL be one sentence of at most 25 words with no OCR damage.
4. THE reading file `docs/sayings.md` SHALL list all 30 with year, page and link, and say which copy fixes were made (a hyphen at a line end joined, the space before a semicolon closed).

### Requirement 2: The section

1. THE Saying section SHALL print in the Morning Paper and SHALL be left out of the Daily Haunt with the reason "Only in the Morning Paper."
2. THE saying printed for a date SHALL be `SAYINGS[dayNumber(date) mod 30]`, so every saying comes up once in 30 days and everyone gets the same one on the same day.
3. THE section SHALL print a small-cap label, the saying in the serif, and under it "Poor Richard, <year>".
4. IF the serif cannot draw a character of the text, THEN the text SHALL print as kit text, so no word changes.

### Requirement 3: Length

1. THE Saying SHALL be the first section the length budget removes, before the tarot card and the riddle.
2. WITH a budget of 35 cm, the paper SHALL be at most 35 cm at 80 mm and 58 mm, within the ink limit, and every older section SHALL print as it did without the Saying.

### Requirement 4: Scope

1. THE spec SHALL NOT add a download or touch `story-library/src/data/`. Tests SHALL NOT use the network.

## Traceability

| Request | Requirement |
| --- | --- |
| One saying, everyday paper only, not the Haunt | 2.1 |
| Bundle of 30, by date, same for everyone | 1.1, 2.2 |
| Word for word, year and page or link recorded | 1.2, 1.3 |
| Skip race, women, servants, drink, the body | Introduction, 1.1 |
| "Poor Richard, 1737" under the saying | 2.3 |
| First thing cut over 35 cm | 3.1, 3.2 |
| All 30 in `docs/sayings.md` | 1.4 |
