# Implementation Plan: The press prints through a slot

Tests come before the code they test. Run `pnpm test` at every checkpoint. Commit by explicit path.

## Tasks

- [ ] 1. Write `kit/web/test/feed-step.unit.test.ts` (slow-down math, step size, floor, longest feed) and update `press-feed.unit.test.ts`, `screen.speed.property.test.ts`, `screen.story.property.test.ts` with honest bounds. _Requirements 2.1 to 2.4._
- [ ] 2. Add `kit/web/src/feed-step.ts`, change `screen-printer.ts` (32-row grid, `setBlackShares`) and `use-printing.ts`. _Requirements 2.1 to 2.5._
- [ ] 3. Checkpoint: run `pnpm test`.
- [ ] 4. Write `kit/web/test/press-slot.unit.test.ts` (windowing and cutting in `usePrinting`: reduced motion, failed job, 900 ms, tear buttons hidden) and add CSS checks to `press.css.unit.test.ts`. _Requirements 1.9 to 1.11, 3, 4._
- [ ] 5. Add `windowing` and `cutting`, the Control props, `--tt-feed` in the canvas Surface, and the window, knife and jolt in `press.css`. _Requirements 1, 3, 4._
- [ ] 6. Write the Playwright tests in `apps/brief`, `apps/stories` and `site` (geometry, no page scroll, dock, restored layout). _Requirements 1.3 to 1.10._
- [ ] 7. Wire the three pages. _Requirements 1.2, 1.8, 1.10._
- [ ] 8. Checkpoint: run `pnpm test`.
- [ ] 9. Recount spec folders, take the pictures into `records/images/round5/c/`, write `## Group C (C1 to C4)` in `records/2026-12-03-round-5.md`. _All._

## Task dependency graph

```json
{
  "1": [],
  "2": ["1"],
  "3": ["2"],
  "4": ["3"],
  "5": ["4"],
  "6": ["5"],
  "7": ["6"],
  "8": ["7"],
  "9": ["8"]
}
```
