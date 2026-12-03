# Implementation Plan: After a tear-off, the tear-off buttons still say the paper can be torn

Tests come before the code they test. Run `pnpm test` at every checkpoint. Commit by explicit path.

## Tasks

- [x] 1. Write `kit/web/test/screen.torn-label.unit.test.ts`.
- [x] 2. Add `slipTorn` to `use-printing.ts`, the prop and counter to `ScreenPrinter.ts`, the text, and the Machine prop.
- [x] 3. Checkpoint: run `pnpm test` from the repo root. See the job 1 record for the pass and fail counts.
