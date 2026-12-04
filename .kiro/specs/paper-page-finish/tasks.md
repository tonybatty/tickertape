# Implementation Plan: Morning Paper page finish

Tests come before the code they test. Run `pnpm test` at every checkpoint. Commit by explicit path.

## Tasks

- [x] 1. Print paper button (Requirement 1)
  - [x] 1.1 Write the checks in `apps/brief/test/e2e/paper-page-finish.e2e.test.ts`. _Requirements: 1.1 to 1.4_
  - [x] 1.2 Change `machine.css`, `Machine.ts`. _Requirements: 1.1 to 1.4_
- [x] 2. Masthead boxes (Requirement 4)
  - [x] 2.1 Write `apps/brief/test/receipt/masthead-boxes.unit.test.ts`. _Requirements: 4.1 to 4.3_
  - [x] 2.2 Change `compose.ts`. _Requirements: 4.1 to 4.3_
- [x] 3. Switches (Requirement 7)
  - [x] 3.1 Add the switch checks to the e2e file. _Requirements: 7.1 to 7.4_
  - [x] 3.2 Change `newspaper.css` and `machine.css`. _Requirements: 7.1 to 7.4_
- [x] 4. Form (Requirement 9)
  - [x] 4.1 Add the form checks to the e2e file. _Requirements: 9.1 to 9.4_
  - [x] 4.2 Change `Form.ts`, `App.ts`, `machine.css`. _Requirements: 9.1 to 9.4_
- [x] 5. Checkpoint: run `pnpm test` from the repo root.
- [ ] 6. Write the section in `records/2026-12-04-polish-2.md` and the pictures in `records/images/polish2/paper/`.

```json
{
  "tasks": {
    "1": [], "2": [], "3": [], "4": ["1"], "5": ["1", "2", "3", "4"], "6": ["5"]
  }
}
```
