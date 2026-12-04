# Implementation Plan: The story ticket and the site finish

Tests come before the code they test. Commit by explicit path.

## Tasks

- [x] 1. Write `apps/stories/test/receipt.ticket.test.ts` (Properties 1 and 2; Requirements 1, 2).
- [x] 2. Add `apps/stories/src/receipt/ticket.ts` and use it in `parts.ts`; update the parts tests and draw the story goldens again (Requirements 1, 2).
- [ ] 3. Write `site/test/finish.browser.test.ts` and `site/test/hello-margin.unit.test.ts` (Properties 3 and 4; Requirements 3 to 5).
- [ ] 4. Change `site/src/front.css`, `site/src/style.css` and `site/src/hello-document.ts` (Requirements 3 to 5).
- [ ] 5. Checkpoint: run `pnpm test` from the repo root. Write the record `records/2026-12-04-polish-2.md`.

```json
{"tasks": {"1": [], "2": ["1"], "3": [], "4": ["3"], "5": ["2", "4"]}}
```
