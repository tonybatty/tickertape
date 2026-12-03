# Tasks: Real paper, margins, solid text and plates

- [x] 1. Tests first
  - [x] 1.1 `kit/core/test/raster/escpos.margins.unit.test.ts`: exact head and tail bytes, 58 and 80 mm, unchanged bytes without the fields, no tail feed without a cutter, round trip.
    - _Requirements: 1.1 to 1.3, 2.1 to 2.5, 3.1 to 3.3, 7.1_
  - [x] 1.2 `kit/web/test/real-printer.margins.unit.test.ts`: `MUNBYN_ITPP047` and `GENERIC_58MM` jobs through `runJob` and the fake printer end in the exact tail and start with the exact head.
    - _Requirements: 1.2, 2.2, 2.5_
  - [x] 1.3 `kit/core/test/raster/type.solid.unit.test.ts`: one threshold, two draws equal, the small-type coverage, the 9 dot cap.
    - _Requirements: 4.1 to 4.3, 5.1_
  - [x] 1.4 `apps/brief/test/receipt/solid-text.unit.test.ts` and `apps/stories/test/receipt.solid-text.unit.test.ts`: every text line is 9 dots or more at 384 and 576 dots.
    - _Requirements: 5.2_
  - [x] 1.5 Tighten `story-library/test/pictures.unit.test.ts`: 58 mm ink share at most `MAX_INK_SHARE_58`.
    - _Requirements: 6.2, 6.4_
- [x] 2. Kit code: profile fields, encoder, decoder, web profiles.
  - _Requirements: 1, 2, 3_
- [x] 3. Kit code: type drawing, coverage and cap height.
  - _Requirements: 4, 5_
- [x] 4. Plate maker, treatments, `story-library/scripts/contact-sheet.ts`, rebuild the 58 mm plates with `pnpm stories:pictures`.
  - _Requirements: 6_
- [x] 5. Checkpoint: run `pnpm test`.
- [x] 6. Pictures in `records/images/round7b/print/`, the record section in `records/2026-12-03-round-7b.md`.
  - _Requirements: 1 to 6_
- [x] 7. Final checkpoint: run `pnpm test`, check `git status --short`, push `round7b/print`.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "1.2", "1.3", "1.4", "1.5"] },
    { "id": 1, "tasks": ["2", "3", "4"] },
    { "id": 2, "tasks": ["5"] },
    { "id": 3, "tasks": ["6"] },
    { "id": 4, "tasks": ["7"] }
  ]
}
```
