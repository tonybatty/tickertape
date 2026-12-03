# Requirements: Paper choices (sections, no story, new riddles, gentle news)

Round 7b, items 5 to 8. Where this spec disagrees with `morning-paper`, `paper-extras`, `paper-calm`, `paper-saying`, `riddle-card-data`, `riddle-yesterday` or `paper-broadsheet`, this spec wins for the points it names.

## Glossary

- **Section**: one part of the paper with its own id in `SectionId`.
- **Choosable Section**: weather, news, onThisDay, sky (the dark hours in the Haunt), moon, tarot (card of the day), riddle, saying, sudoku, todos, and the QR code (`storyStub`).
- **Choices**: the saved on/off value of each Choosable Section. All on by default.
- **Gentle filter**: the one word list in `apps/brief/src/receipt/gentle.ts`.

## Requirement 1: Choose the Sections

**User story:** A visitor who never wants the sudoku turns it off once and the paper never prints it on that device.

1. The order form shall hold a "Sections" part inside the form card with one lever switch for each Choosable Section.
2. When no choice was ever saved, every switch shall be on.
3. When a switch is changed, the system shall save the Choices on the device with the other form settings, with a version number.
4. When saved data has no version or an older version, the system shall load it, set every Section it does not name to on, and ignore values that are not true or false.
5. While a Section is off, `buildPaper` shall not build it, and it shall not count in the length or the Fit list as left out for length.
6. While a Section that exists in one edition only (the card of the day and the moon, Haunt only; the saying, Morning Paper only) is on, it shall appear only in its edition as before. Its switch shall stay in the form in both editions.
7. When a Section is turned off, the paper shall have no gap, rule or label left by it.
8. The masthead and the note stay: they have no switch.

## Requirement 2: No story in the Morning Paper

1. The Morning Paper and the Daily Haunt shall not print a story, in either edition.
2. The "Another story?" QR code that points to the Story dispenser shall stay.
3. `story` shall leave `SectionId`, `SECTION_ORDER`, `PRIORITY`, `HAUNT_PRIORITY`, `CUT_ORDER` and `SECTIONS_BUILT`.
4. Code the paper no longer uses for the story (`story.ts`, the story composers, the stories input) shall be removed.

## Requirement 3: New riddles

1. `RIDDLES` shall hold 30 riddles, each with an id, text, answer and a `source` of `"traditional"` or `"new"`.
2. Each riddle shall be short (at most 160 characters), in plain present-day English, and have one fair answer.
3. No riddle shall be copied from a modern book or website.
4. `docs/riddles.md` shall list all 30 with their answers and source marks. `docs/riddles-and-cards.md` shall point to it in place of the riddle part and keep the card meanings.
5. The paper shall not print yesterday's riddle.
6. The riddle Section shall print today's riddle with no book credit line.
7. When the riddle Section is on, the paper shall print today's answer at the very bottom, below the to-dos, the QR code and the imprint, as a picture turned 180 degrees, in type at least 9 dots tall in solid black.
8. The riddle of a date shall be chosen by the date as before (`riddleFor`).
9. When the length budget removes the riddle Section, its answer shall go with it.

## Requirement 4: Gentle news

1. `gentle.ts` shall hold one word list (deaths, died, dies, killed, killing, murder, war, attack, bombing, shooting, disaster, earthquake, flood, crash, collision, crime, arrested, terror, and the other forms listed in the file) and one function `isGentle(text)`.
2. `isGentle` shall match whole words, ignoring case.
3. `parseNews` shall keep up to three headlines that are gentle, in feed order.
4. When fewer than two gentle headlines remain, `parseNews` shall print those and fill up to two with gentle "On this day" items of the same feed.
5. News saved earlier shall be filtered again when the paper is built.
6. The news Section shall print the line "Headlines are chosen to be gentle." beside the news credit.
7. The "On this day" Section shall use a gentle item.

## Requirement 5: What does not change

1. Dots are black. The ink limit holds. Rule gaps hold.
2. At 80 mm, both editions at the 45 cm default keep every Section that is on. The cut order at 35 cm is unchanged apart from the removed story.
3. Story picks and text in the Story dispenser are not touched.
