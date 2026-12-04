# Bugfix Requirements: the Morning Paper descriptions

## Current behaviour

1. The Morning Paper page intro in `apps/brief/index.html`, the Morning Paper paragraph in `README.md`, the Morning Paper bullet in `docs/kiro-writeup.md` and the card on the site (`PAPER_CLAIMS` in `site/src/copy.ts`) say the paper prints a story. The paper prints no story since round 7b. It prints a QR code to the Story dispenser (`storyStub`).
2. `README.md` also says the Haunt changes the look "and nothing else", and that the story of the day is the same with it on or off. The Haunt also swaps parts: the moon and a card of the day with it on, a saying of the day with it off.
3. None of them mention the switch for each part, the riddle, or that the news is chosen to be gentle.

## Expected behaviour

1. WHEN a description names what the paper prints, IT SHALL name only parts that `apps/brief/src/receipt/sections.ts` prints: weather, gentle news, on this day, sun times and dark hours, riddle with its answer upside down at the foot, sudoku, to-dos, a QR code to the Story dispenser, and in the Daily Haunt the moon and a card of the day, otherwise a saying of the day.
2. THE descriptions SHALL say that each part has a switch.
3. THE site card line SHALL be built from the Section ids as before, with "gentle news" and "a riddle" in place of "the news" and "a short story".

## Unchanged behaviour

1. Every number, link and sentence that the judge-pack tests pin, except the spec-folder count, which goes from 79 to 80.
2. The Story dispenser's descriptions, which are true.
