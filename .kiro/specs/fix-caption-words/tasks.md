# Implementation Plan: Picture caption words print in the Morning Paper's news

Tests come before the code they test. Run `pnpm test` at every checkpoint. Commit by explicit path.

## Tasks

- [x] 1. Write `apps/brief/test/receipt/caption-words.unit.test.ts` (Requirements 1 to 4).
- [x] 2. Add `stripCaptionWords` to `news.ts` and use it in `parseNews` and `compose.ts`.
- [x] 3. Checkpoint: run `pnpm test` from the repo root. See `records/2026-12-03-round-3-fixes.md`.
