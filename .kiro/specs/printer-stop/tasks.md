# Implementation Plan: The tear lip stays off the paper, and the paper stops without a jolt

Tests come before the code they test. Run `pnpm test` at every checkpoint. Commit by explicit path.

## Tasks

- [x] 1. Write `site/scripts/printer-stop-checks.ts` and run it on master for the before numbers (Requirements 2, 3, 4, 5).
- [ ] 2. Change the tests: `kit/web/test/press.css.unit.test.ts`, `kit/web/test/press-slot.unit.test.ts`, `kit/web/test/press.control.unit.test.ts` (Properties 1 to 4; Requirements 1 to 5). They fail first.
- [ ] 3. Move the lip into the body and take the paper's negative margin out in `kit/web/src/vue/ScreenPrinter.ts` and `kit/web/src/press.css` (Requirements 1, 2, 3).
- [ ] 4. Delete the knife and the jolt in `kit/web/src/press.css` (Requirements 4, 5).
- [ ] 5. Checkpoint: run `pnpm test` from the repo root.
- [ ] 6. Run the browser checks, take the after pictures, recount the spec folders in `README.md`, `docs/write-up-facts.md` and `docs/kiro-writeup.md`, and write `records/2026-12-03-printer-stop.md`.

## Task dependency graph

```json
{
  "1": [],
  "2": ["1"],
  "3": ["2"],
  "4": ["2"],
  "5": ["3", "4"],
  "6": ["5"]
}
```
