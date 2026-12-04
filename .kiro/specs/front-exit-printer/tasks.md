# Implementation Plan: The front-exit printer and the connect prompt

Tests come before the code they test. Every test task is required. Run `pnpm test` at each checkpoint. Commit by explicit path.

## Tasks

- [x] 1. Take the "before" pictures with `site/scripts/front-exit-checks.ts` into `records/images/morning-1b/press/`. _Requirements 1 to 4._
- [x] 2. Rewrite the geometry checks in `kit/web/test/press.css.unit.test.ts`, `press.finish.unit.test.ts` and `press-slot.unit.test.ts`. _Requirements 1 to 4._
- [x] 3. Change `press.css`, `PrinterRow.ts` and `text.ts` (and the text tests). _Requirements 1 to 4._
- [x] 4. Checkpoint: run `pnpm test`.
- [x] 5. Run `site/scripts/front-exit-checks.ts` for the "after" pictures and fix what it finds. _Requirements 1.2, 2.1, 4.2._
- [x] 6. Recount spec folders in `README.md`, `docs/write-up-facts.md` and `docs/kiro-writeup.md`, and write `## 1 and 2. Front-exit printer and the connect prompt` in `records/2026-12-04-morning-1b.md`. _All._
- [x] 7. Checkpoint: run `pnpm test`.

## Morning fix 1d: no cutter on screen

- [ ] 8. Rewrite the checks that pin the tear bar: `kit/web/test/press.css.unit.test.ts` (the `--tt-bar-*` colours test and Property 3 test) and `kit/web/test/press.control.unit.test.ts` (the lip child); extend `site/scripts/front-exit-checks.ts`. _Requirement 2.4._
- [ ] 9. Remove the bar from `press.css` and `ScreenPrinter.ts`. _Requirements 2.3 to 2.5._
- [ ] 10. Checkpoint: run `pnpm test`, then the pictures with `site/scripts/front-exit-checks.ts`, and write `## 1d. No cutter on screen` in `records/2026-12-04-morning-1c.md`. _All._
- [ ] 11. Remove the tongue's saw-tooth and slide, add `site/scripts/print-start-checks.ts` and the CSS tests. _Requirements 5.1 to 5.3._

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
  "9": ["8"],
  "10": ["9"],
  "11": ["10"]
}
```
