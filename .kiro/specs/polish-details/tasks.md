# Implementation Plan

- [x] 1. Story plates at 58 mm
  - [x] 1.1 Write tests first: Property 3 and the treatment test in `story-library/test/pictures.unit.test.ts`
    - _Requirements: 1.1 to 1.4, 1.6_
  - [x] 1.2 Add the measures, `Treatment`, `cropBy`, `sharpenTone` to `story-library/src/picture-plate.ts`, `story-library/src/plate-treatments.ts`, and apply them in `story-library/scripts/pictures.ts`; make the plates again
    - _Requirements: 1.5 to 1.8_

- [x] 2. Weather paragraph and rain
  - [x] 2.1 Write tests first: `apps/brief/test/receipt/polish-details.test.ts` (Properties 1 and 2)
    - _Requirements: 2.1, 3.1_
  - [x] 2.2 Add `centreInk` in `compose.ts`; keep the rain inside the cloud in `engraveRain`
    - _Requirements: 2.1, 2.2, 3.1_

- [x] 3. Checkpoint: run `pnpm test`

- [x] 4. Add the Group 4 section to `records/2026-12-03-polish.md`, with pictures in `records/images/polish/g4/`
  - _Requirement: none. The roadmap asks for a record_

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "2.1"] },
    { "id": 1, "tasks": ["1.2", "2.2"] },
    { "id": 2, "tasks": ["3"] },
    { "id": 3, "tasks": ["4"] }
  ]
}
```
