# Requirements: Riddle and card data

## Introduction

Round 3, Part 3 of `records/2026-12-03-round-3-data.md` adds a riddle and a tarot card to the Morning Paper. This spec covers the data step only: 30 riddles and 22 card meanings, copied from public domain books, with their sources. The paper code that prints them is a later step and is not in this spec.

Tony's hard rule: the project never writes a riddle, an answer or a card meaning. Everything is copied from the book text.

## Glossary

- **Riddle record**: one entry in `RIDDLES` (`apps/brief/src/receipt/extras/riddles.ts`).
- **Card record**: one entry in `CARDS` (`apps/brief/src/receipt/extras/cards.ts`).
- **Full passage**: the whole copied entry for a card, reversed meaning included.
- **Shortened meaning**: the full passage with whole sentences or clauses cut out. Nothing is reworded or added.
- **Reading file**: `docs/riddles-and-cards.md`.

## Requirements

### Requirement 1: Riddles

**User story:** As Tony, I want 25 riddles that read well alone on a small receipt, copied from old books, so that I can approve them before they print.

#### Acceptance criteria

1. THE data SHALL hold exactly 25 riddle records with unique ids.
2. EACH riddle record SHALL have a non-empty riddle text and a non-empty answer, both copied from the book.
3. EACH riddle text SHALL be at most four lines and at most 35 words.
4. EACH riddle record SHALL name its book, year (before 1931), edition and publisher, printed page, answer page and a link to the page in the Internet Archive.
5. WHERE OCR damage was fixed, THE record SHALL say what was fixed and what it was checked against.
6. THE riddles SHALL hold no racial, sexual or violent-death content, and none that needs a picture.

### Requirement 2: Cards

**User story:** As Tony, I want the 22 major cards with their meanings copied from Waite, so that the Daily Haunt card of the day says nothing the project made up.

#### Acceptance criteria

1. THE data SHALL hold exactly 22 card records, numbered 0 to 21 once each, with unique ids.
2. EACH card record SHALL hold the full passage and a shortened meaning of at most 25 words.
3. EVERY word of the shortened meaning SHALL appear in the full passage, in the same order.
4. EACH card record SHALL name its book, author, year (1910), edition, section, printed page and a link to the page.

### Requirement 3: Reading file

**User story:** As Tony, I want one plain file with everything, so that I can read it in one sitting.

#### Acceptance criteria

1. THE reading file SHALL list all 25 riddles with answers, and all 22 cards with the shortened meaning and the full passage, each with book, page and link.
2. THE reading file SHALL say which fixes were made to the copied text (spacing, joined hyphens, three OCR faults, the abridged mark).

### Requirement 4: Scope

#### Acceptance criteria

1. THIS spec SHALL NOT change the paper receipt code, `story-library/src/data/`, or any steering file.
2. THE tests SHALL NOT use the network.

## Traceability

| Round 3 request | Requirement |
| --- | --- |
| 25 riddles (30 first, five removed by Tony), picked from public domain books, copied word for word | 1.1, 1.2, 1.3 |
| Book, year, edition, page and link for each | 1.4, 2.4 |
| OCR fixes recorded | 1.5 |
| Nothing offensive, no picture needed | 1.6 |
| 22 major cards from Waite 1910, shortened by cutting only | 2.1, 2.2, 2.3 |
| One plain file for Tony to read | 3.1, 3.2 |
| Do not touch the paper receipt code | 4.1 |
