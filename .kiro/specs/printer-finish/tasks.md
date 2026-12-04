# Implementation Plan: The printer's finish

Tests come before the code they test. Run `pnpm test` at every checkpoint. Commit by explicit path.

## Tasks

- [x] 1. Write `site/scripts/press-finish-checks.ts` and run it on master for the before numbers and pictures (all requirements).
- [x] 2. Item 2: tests in `kit/web/test/press.css.unit.test.ts` and `kit/web/test/press.finish.unit.test.ts`, then slot and lip in `press.css` (Requirements 1 to 5).
- [x] 3. Item 3: gutters in `apps/stories/src/style.css` and a check in the script (Requirement 6).
- [x] 4. Item 5: tests, then the tear row in `ScreenPrinter.ts` and the tear edge in `press.css`, `canvas-surface.ts`, `screen-printer.ts`, `surface.ts` (Requirements 7, 8).
- [x] 5. Item 6: tests, then the front details in `press.css` (Requirements 9 to 11).
- [x] 6. Item 11: tests, then the tongue in `press.css` (Requirements 12 to 14).
- [x] 7. Checkpoint: run `pnpm test` from the repo root.
- [x] 8. Run the browser checks, take the after pictures, recount the spec folders, and write the section in `records/2026-12-04-polish-2.md`.

## Task dependency graph

```json
{
  "1": [],
  "2": ["1"],
  "3": ["1"],
  "4": ["2"],
  "5": ["2"],
  "6": ["4"],
  "7": ["3", "4", "5", "6"],
  "8": ["7"]
}
```
