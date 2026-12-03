# Implementation Plan: Paper choices

Tests come before the code they test. Run `pnpm test` at every checkpoint. Commit by explicit path.

## Tasks

- [ ] 1. Write tests: `gentle.unit.test.ts`, news filter cases in `news.unit.test.ts`, `paper-choices.test.ts` (sections, riddle answer, no story, riddle data), store tests. Update tests that pin the story, yesterday's riddle and the old riddle data. _Requirements 1 to 4._
- [ ] 2. Add `gentle.ts` and change `parseNews`, `news()`, the news Section. _Requirements 4._
- [ ] 3. Replace `riddles.ts` data, write `docs/riddles.md`, point `docs/riddles-and-cards.md` to it. _Requirements 3.1 to 3.4._
- [ ] 4. Remove the story (types, sections, build, compose, `story.ts`, usePaper input, words). _Requirements 2._
- [ ] 5. Riddle changes: no yesterday, answer Section rotated at the bottom. _Requirements 3.5 to 3.9._
- [ ] 6. Choices: store, `PaperInput.sections`, `buildPaper`, form, `usePaper`. _Requirements 1._
- [ ] 7. Checkpoint: run `pnpm test` from the repo root.
- [ ] 8. Pictures into `records/images/round7b/paper/`, `## Paper: sections, no story, riddles, gentle news` in `records/2026-12-03-round-7b.md`, recount spec folders.

## Task dependency graph

```json
{
  "1": [],
  "2": ["1"],
  "3": ["1"],
  "4": ["1"],
  "5": ["3", "4"],
  "6": ["4", "5"],
  "7": ["2", "6"],
  "8": ["7"]
}
```
