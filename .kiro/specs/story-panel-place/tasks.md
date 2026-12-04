# Tasks: the Story dispenser's key panel never covers the printer

- [x] 1. Write the check first: `site/scripts/story-panel-overlap.ts` and `tools/prove/test/story-panel-place.browser.test.ts`. On master `30a635c` it reported 2 overlaps, at 1024 wide after a print (requirements 1, 2).
- [x] 2. Place the panel above the printer from 601 to 1279 px in `apps/stories/src/style.css` (requirement 1).
- [x] 3. Checkpoint: the check reports NO OVERLAP, and `pnpm test` passes.
- [x] 4. Record in `records/2026-12-04-story-panel.md`, with before and after pictures in `records/images/story-panel/`.

```json
{"1": [], "2": ["1"], "3": ["2"], "4": ["3"]}
```
