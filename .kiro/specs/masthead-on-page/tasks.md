# Tasks: masthead price box on the page

- [x] 1. Write `apps/brief/test/receipt/masthead-page.unit.test.ts` and see it fail on the old code (ONE drawn at 88 percent on 80 mm). Requirements: Expected 1, 3.
- [x] 2. In `rightEar` (`apps/brief/src/receipt/broadsheet/compose.ts`) set "ONE" and "PENNY" on separate lines when "ONE PENNY" is wider than the text area. Requirements: Expected 1, 2; Unchanged 1, 4.
- [x] 3. Checkpoint: run `pnpm test`. Requirements: Unchanged 2.
- [x] 4. Pictures at 1920 by 1080, light and dark, before and after, in `records/images/polish2/masthead/`; append the finding to `records/2026-12-04-polish-2.md`; recount spec folders to 90. Requirements: Expected 1.

```json
{"tasks":[{"id":"1","dependsOn":[]},{"id":"2","dependsOn":["1"]},{"id":"3","dependsOn":["2"]},{"id":"4","dependsOn":["3"]}]}
```
