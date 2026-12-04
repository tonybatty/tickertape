# Implementation Plan: One calm row above the printer

Tests come before the code they test. Every test task is required. Run `pnpm test` at each checkpoint. Commit by explicit path.

## Tasks

- [x] 1. Take the "before" pictures into `records/images/morning-1g/` with `site/scripts/panel-and-status-checks.ts`. _Requirements 1 to 6._
- [x] 2. Write the tests: edges, words and controls in `site/scripts/panel-and-status-checks.ts`, `kit/web/test/settings-row.unit.test.ts`, the CSS rules in `kit/web/test/press.css.unit.test.ts`; update the tests that pin the old words and controls (`kit/web/test/text.unit.test.ts`, `kit/web/test/views.property.test.ts`, `kit/web/test/controls.ssr.property.test.ts`, `kit/web/test/text.property.test.ts`, `site/scripts/front-exit-checks.ts`, `tools/prove/test/shared-printer.browser.test.ts`, `apps/brief/test/e2e/printer-connect.e2e.test.ts`, `apps/brief/test/e2e/tighten.e2e.test.ts`, `apps/stories/test/browser/polish-layout.browser.test.ts`). _Requirements 1 to 6._
- [x] 3. Change `kit/web/src/text.ts`, `PrinterRow.ts`, `press.css`, `apps/stories/src/style.css`, `apps/stories/src/text.ts`. _Requirements 1 to 6._
- [x] 4. Checkpoint: run `pnpm test`.
- [x] 5. Run the script for the "after" pictures and fix what it finds. _Requirements 1 to 6._
- [x] 6. Recount spec folders in `README.md`, `docs/write-up-facts.md` and `docs/kiro-writeup.md`; write `## 1g. One calm row` in `records/2026-12-04-morning-1c.md`. _All._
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
