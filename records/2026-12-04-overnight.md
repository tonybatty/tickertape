# Overnight record, 4 December 2026

## 2. Morning Paper descriptions

Branch `fix/morning-paper-words`, from master 9806412. Spec: `.kiro/specs/morning-paper-words/`.

The paper prints no story since round 7b (`storyStub` is a QR code to the Story dispenser), but four places still said it did. Changed to match `apps/brief/src/receipt/sections.ts`:

- `apps/brief/index.html`: the intro names gentle news, on this day, the sun, a riddle, a sudoku and to-dos, and says each part can be switched off. `apps/brief/src/ui/text.ts` held no story claim.
- `README.md`: the Morning Paper paragraph, and the false line that the Haunt changes only the look (it adds the moon and a card of the day and drops the saying).
- `docs/kiro-writeup.md`: the Morning Paper bullet. `docs/write-up-facts.md` made no story claim.
- `site/src/copy.ts`: the card claims are "gentle news" and "a riddle" (the `story` claim never matched an id), and the line adds "You can switch off any part." Tests `site/test/copy.unit.test.ts` and `site/test/built-page.test.ts` follow, by this spec. The site's "a small daily paper and a story to print from it" is true (the story comes from the Story dispenser) and stays.

Spec folders 79 to 80 in `README.md`, `docs/write-up-facts.md`, `docs/kiro-writeup.md`. Merged with section 1 the count is 81.

`pnpm test`: 494 files passed, 3 skipped; 3490 tests passed, 12 skipped. No judge-pack check was loosened.
