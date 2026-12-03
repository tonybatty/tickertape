# Implementation Plan: Story text prints with the source book's marks

Tests come before the code they test. Run `pnpm test` at every checkpoint. Commit by explicit path.

## Tasks

- [x] 1. Write `story-library/test/cleanForPrint.test.ts`, `apps/brief/test/stories.unit.test.ts` and the plugin test.
- [x] 2. Add `story-library/src/printText.ts` and export it.
- [x] 3. Use it in `apps/stories/vite/stories-module.ts` and `apps/brief/src/stories.ts`.
- [x] 4. Checkpoint: run `pnpm test` from the repo root. See the job 1 record for the pass and fail counts.
