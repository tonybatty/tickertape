# Implementation Plan: Lining figures in all serif text

Tests come before the code they test. Run `pnpm test` at every checkpoint. Commit by explicit path.

## Tasks

- [x] 1. Write `kit/core/test/raster/lining-figures-body.unit.test.ts` (Properties 1 to 3) and `apps/brief/test/receipt/lining-figures-paper.unit.test.ts` (Property 4).
- [x] 2. Draw digits of `serif` and `serif-italic` from `headline-sturdy` in `place`, with or without small capitals.
- [x] 3. Redraw only the goldens that change because of digits, and draw the before and after pictures.
- [x] 4. Checkpoint: run `pnpm test` from the repo root. See `records/2026-12-03-round-3-fixes2.md`.
