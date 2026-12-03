# Implementation Plan: Caption words in the "On this day" line

Tests come before the code they test. Run `pnpm test` at every checkpoint. Commit by explicit path.

## Tasks

- [x] 1. Write `apps/brief/test/receipt/otd-caption-words.unit.test.ts` (Requirements 1 to 3).
- [x] 2. Apply `stripCaptionWords` in `parseNews` and in `onThisDay` of `compose.ts`.
- [x] 3. Checkpoint: run `pnpm test` from the repo root. See `records/2026-12-03-round-3-fixes2.md`.
