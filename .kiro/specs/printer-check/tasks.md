# Implementation Plan: Printer check

## Overview

Tests first, then code. Every test task is required. A task is done when `pnpm test` passes.

## Tasks

- [ ] 1. Optional USB fields
  - [ ] 1.1 Write `kit/web/test/check.report.property.test.ts` with generated devices that have and lack the optional fields. **Properties 8 and 9. Validates: Requirements 1.1 to 1.4**
  - [ ] 1.2 In `kit/web/src/usb-like.ts` add the optional fields named in the design. In `kit/web/test/fake-usb.ts` add optional `subclass`, `protocol`, `productName` and `manufacturerName` to `FakeDeviceSpec` and pass them through. _Requirements: 1.3, 5.2_
- [ ] 2. The ruler
  - [ ] 2.1 Write `kit/web/test/check.ruler.property.test.ts`. **Properties 1 to 4. Validates: Requirements 3.1 to 3.7**
  - [ ] 2.2 Write `kit/web/check/check.ts`: `rulerMarks`, `rulerBitmap`, `checkProfile`, `buildCheckBytes` for `ruler`. _Requirements: 3.1 to 3.7, 5.1_
- [ ] 3. The cut tests
  - [ ] 3.1 Write `kit/web/test/check.cuts.unit.test.ts`. **Properties 5, 6 and 7. Validates: Requirements 4.1 to 4.4**
  - [ ] 3.2 Add `full-cut` and `partial-cut` to `buildCheckBytes` in `check.ts`. _Requirements: 4.1 to 4.4_
- [ ] 4. The report and the sending
  - [ ] 4.1 Write `kit/web/test/check.send.unit.test.ts`. **Properties 10, 11 and 12. Validates: Requirements 2.1 to 2.6, 5.3**
  - [ ] 4.2 Add `describeDevice`, `reportLines`, `FAILURE_LINES` and `sendCheck` to `check.ts`. _Requirements: 1.1 to 1.5, 2.1 to 2.6_
- [ ] 5. Checkpoint: run `pnpm test`
- [ ] 6. The page
  - [ ] 6.1 Write `kit/web/test/check.build.test.ts`: the build runs into a temporary folder, `index.html` points to no other site, no built file fetches another site, and the root and `kit/web` `package.json` files hold `check:dev` and `check:build`. **Validates: Requirements 5.4, 6.1, 6.2**
  - [ ] 6.2 Write `kit/web/check/index.html`, `main.ts`, `vite.config.ts` (a relative base, host `127.0.0.1`) and the scripts. _Requirements: 1.5, 2.1 to 2.5, 6.1, 6.2, 7.1, 7.2_
- [ ] 7. The paper trail
  - [ ] 7.1 Write `kit/web/docs/first-print-checklist.md`, fewer than 60 lines, in numbered steps. _Requirement: 8.2_
  - [ ] 7.2 Write `records/2026-12-02-first-print-prep.md`. _Requirement: 8.1_
- [ ] 8. Final checkpoint: run `pnpm test` and `pnpm check:build`

## Notes

- Never weaken a test to make it pass. Never edit the requirements or design once committed.
- Tests never use a real device, a browser or the network.
- `docs/research/munbyn-itpp047-usb.md` is written before this spec and is not a task.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "2.1", "3.1", "4.1", "6.1"] },
    { "id": 1, "tasks": ["1.2"] },
    { "id": 2, "tasks": ["2.2"] },
    { "id": 3, "tasks": ["3.2"] },
    { "id": 4, "tasks": ["4.2"] },
    { "id": 5, "tasks": ["5"] },
    { "id": 6, "tasks": ["6.2"] },
    { "id": 7, "tasks": ["7.1", "7.2"] },
    { "id": 8, "tasks": ["8"] }
  ]
}
```
