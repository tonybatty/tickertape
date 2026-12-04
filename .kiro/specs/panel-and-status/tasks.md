# Implementation Plan: The story panel on a wide screen and the status line

Tests come before the code they test. Every test task is required. Run `pnpm test` at each checkpoint. Commit by explicit path.

## Tasks

- [x] 1. Write `site/scripts/panel-and-status-checks.ts` and take the "before" pictures into `records/images/morning-1c/ui/`. _Requirements 1 and 2._
- [x] 2. Write the tests: `tools/prove/test/panel-and-status.browser.test.ts` (runs the script) and the CSS rules in `kit/web/test/press.css.unit.test.ts`. Change the old geometry tests that expect the panel under the printer or the status cut. _Requirements 1 and 2._
- [x] 3. Change `kit/web/src/press.css` and `apps/stories/src/style.css`. _Requirements 1 and 2._
- [x] 4. Checkpoint: run `pnpm test`.
- [x] 5. Run the script for the "after" pictures and fix what it finds. _Requirements 1 and 2._
- [x] 6. Recount spec folders in `README.md`, `docs/write-up-facts.md` and `docs/kiro-writeup.md`, and write `## 3 and 4. Story panel and status line` in `records/2026-12-04-morning-1c.md`. _All._
- [x] 7. Checkpoint: run `pnpm test`.

## Task dependency graph

```json
{
  "1": [],
  "2": ["1"],
  "3": ["2"],
  "4": ["3"],
  "5": ["4"],
  "6": ["5"],
  "7": ["6"]
}
```
