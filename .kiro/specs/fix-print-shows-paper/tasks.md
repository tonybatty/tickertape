# Implementation Plan: On a phone, Print on the Morning Paper seems to do nothing

Tests come before the code they test. Run `pnpm test` at every checkpoint. Commit by explicit path.

## Tasks

- [x] 1. Write `show-paper.unit.test.ts` and the phone and laptop case in `print.e2e.test.ts`.
- [x] 2. Add `showPaper` to `Machine.ts` and call it from the Print button.
- [x] 3. Checkpoint: run `pnpm test` from the repo root. See the job 1 record for the pass and fail counts.
