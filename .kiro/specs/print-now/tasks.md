# Implementation Plan: Print now

Tests come before the code they test. Run `pnpm test` at every checkpoint. Commit by explicit path.

## Tasks

- [x] 1. Write `kit/web/test/print-now.unit.test.ts` (parameter reading, address cleaning, once flag, no chooser, allowed printer, fallback, no animation frame, release). _Requirements 1.3, 1.5, 2.1 to 2.5, 3.1 to 3.3, 4.1 to 4.3._
- [x] 2. Add `chooser` to `findDevice` and `createUsbTransport`, add `kit/web/src/print-now.ts`, `printNow()` and `fallbackNote` in `use-printing.ts`, and the exports. _Requirements 2, 3, 4._
- [x] 3. Checkpoint: run `pnpm test`.
- [x] 4. Write `apps/brief/test/ui/print-now.unit.test.ts`. _Requirements 1.1, 1.6, 2.5, 4, 5.1._
- [x] 5. Add `printNow()` to `usePaper`, wire `main.ts` and show the note in `App.ts`. _Requirements 1.1, 1.6, 2, 4, 5.1._
- [x] 6. Write `apps/stories/test/print-now.unit.test.ts`. _Requirements 1.2 to 1.5, 2, 4, 5.1._
- [x] 7. Add the `printNow` option to `createStoriesApp`, wire `main.ts`, show the note. _Requirements 1.2 to 1.5, 2, 4, 5.1._
- [x] 8. Write one Playwright test per app (`apps/brief/test/e2e/print-now.e2e.test.ts`, `apps/stories/test/browser/print-now.browser.test.ts`). _Requirements 2.3, 2.4, 4.2._
- [x] 9. Add the README paragraph and recount the spec folders in `docs/write-up-facts.md`, `README.md` and `docs/kiro-writeup.md`. _Requirement 6.1._
- [x] 10. Checkpoint: run `pnpm test`.
- [x] 11. Take the two 1920 by 1080 pictures of the note into `records/images/round5/b/` and write `## Group B` in `records/2026-12-03-round-5.md`. _All._

## Task dependency graph

```json
{
  "1": [],
  "2": ["1"],
  "3": ["2"],
  "4": ["3"],
  "5": ["4"],
  "6": ["3"],
  "7": ["6"],
  "8": ["5", "7"],
  "9": ["8"],
  "10": ["9"],
  "11": ["10"]
}
```
