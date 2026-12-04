# Design: Paper choices

## Parts

- `receipt/gentle.ts`: `GENTLE_BLOCK_WORDS`, `isGentle(text)`, `gentleHeadlines(list)`.
- `receipt/news.ts`: `parseNews` keeps three gentle headlines and fills from gentle "On this day" items. `NewsDay` is unchanged in shape.
- `receipt/store.ts`: `SettingName` gains `"sections"`. Saved value `{ v: 1, on: { [id]: boolean } }`. `Settings.sections: Choices`. `loadSettings` fills the gaps with true.
- `receipt/types.ts`: `PaperInput.sections?: Partial<Record<SectionId, boolean>>` (missing means on). `story` leaves `SectionId`; `stories` leaves `PaperInput`.
- `receipt/sections.ts`: `CHOOSABLE` lists the ids and their form labels. New id `riddleAnswer`, the last Section, built only when the riddle is on and the riddle is not cut. Priority of `riddleAnswer` equals the riddle's, and the budget removes them together (see `budget.ts`).
- `broadsheet/compose.ts`: `riddle()` prints today's riddle only. `riddleAnswer()` draws the answer in `serif` at size 18 (capitals at least 12 dots) in solid black, then `rotate180`. Story composers removed.
- `ui/Form.ts`, `ui/usePaper.ts`: a fieldset "Sections" inside the card with one `lever` switch per Choosable Section, using the haunt switch's markup.

## Correctness properties

- Property 1: A Section that is off never appears in the paper's Fit list or text. Checks 1.5, 1.7.
- Property 2: Saved Choices round-trip, and old or damaged data loads as all on. Checks 1.2 to 1.4.
- Property 3: With every switch on, the paper equals the paper built with no `sections` input. Checks 1.2.
- Property 4: Edition-only Sections stay out of the other edition whatever the switches. Checks 1.6.
- Property 5: No paper mentions a story, and the QR code stays. Checks 2.1 to 2.3.
- Property 6: Every riddle has a source mark, an answer, and at most 160 characters. Checks 3.1, 3.2.
- Property 7: The answer is the last picture, is the rotated bitmap of the answer text, has dots at least 9 tall and prints only black. Checks 3.7.
- Property 8: The paper never prints yesterday's riddle. Checks 3.5.
- Property 9: `isGentle` is false for every word-list match, whole word, any case, and true for a word that only contains one ("warm", "crashing" is a match by listed form only). Checks 4.2.
- Property 10: `parseNews` returns no headline that fails `isGentle`, keeps feed order, and fills to two. Checks 4.3, 4.4.
- Property 11: At 80 mm and 45 cm, both editions keep every Section that is on. Checks 5.2.

## Shortcuts

- The filter is a word list, not a judgement. A violent story with none of the words passes. Upgrade when the feed carries categories.
