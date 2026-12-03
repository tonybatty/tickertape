# Implementation Plan: No flash between the pages

Tests come before the code they test. Run `pnpm test` at every checkpoint. Commit by explicit path.

## Tasks

- [x] 1. Write the recording helper `tools/prove/src/flash.ts` and the "before" pictures and recordings in `records/images/round7/c/`. _Requirements 4.3._
- [x] 2. Write `kit/web/test/look-script.unit.test.ts` (Properties 1 and 2) and the same file (Properties 3 and 4). They fail first. _Requirements 1, 2, 3._
- [x] 3. Write `tools/prove/test/round7-cd.browser.test.ts` (Property 5, with font-loading Property 6). It fails first on the Story dispenser to Morning Paper move. _Requirements 4.3._
- [x] 4. Add the look script, theme-color meta and view-transition rules to the three heads; fill `%HAUNT_DEFAULT%` in `apps/brief/vite.config.ts`; add `DESK_COLOUR` to `kit/web/src/dom/frame.ts`. _Requirements 1, 3._
- [x] 5. Move the Morning Paper header, title and intro into `apps/brief/index.html`; update `App.ts`, `main.ts` and `machine.css`. Update the brief tests that read the old markup. _Requirements 2._
- [x] 6. Checkpoint: run `pnpm test`.
- [x] 7. Take the "after" pictures and recordings into `records/images/round7/c/`, recount spec folders, write `## Group C` in `records/2026-12-03-round-7.md` listing every check that changed. _All._

## Task dependency graph

```json
{
  "1": [],
  "2": [],
  "3": ["1"],
  "4": ["2", "3"],
  "5": ["2", "3"],
  "6": ["4", "5"],
  "7": ["6"]
}
```
