# Implementation Plan: The Morning Paper sits right of centre

Tests come before the code they test. Run `pnpm test` at every checkpoint. Commit by explicit path.

## Tasks

- [x] 1. Write `apps/brief/test/receipt/margins.test.ts` (Property 1) and add Property 4 to `apps/brief/test/e2e/layout.e2e.test.ts` (Requirements 1 to 3).
- [x] 2. Move the tear lines into the margins in `apps/brief/src/receipt/build.ts` (Requirements 1, 2).
- [x] 3. Centre the canvas in `apps/brief/src/ui/machine.css` (Requirement 3).
- [x] 4. Checkpoint: run `pnpm test` from the repo root. See `records/2026-12-03-round-3-fixes.md`.
