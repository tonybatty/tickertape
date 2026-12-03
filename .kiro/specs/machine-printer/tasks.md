# Implementation Plan: The printer as an enamel machine

Tests come before the code they test. Run `pnpm test` at every checkpoint. Commit by explicit path.

## Tasks

- [x] 1. Write `kit/web/test/press.css.unit.test.ts` for the new look (tokens, lip colours, band, no strip, no blank slip, reduced motion, contrast). _Requirements 1 to 9._
- [x] 2. Rewrite `kit/web/src/press.css` and add the band span in `kit/web/src/vue/ScreenPrinter.ts`. _Requirements 1 to 8._
- [x] 3. Checkpoint: run `pnpm test`.
- [x] 4. Pictures into `records/images/round6/p2/`. _Requirements 1, 5, 6, 7._
- [x] 5. Write `## Part 2 printer` in `records/2026-12-03-round-6.md`, recount spec folders. _All._

## Task dependency graph

```json
{
  "1": [],
  "2": ["1"],
  "3": ["2"],
  "4": ["3"],
  "5": ["4"]
}
```
