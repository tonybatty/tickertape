# Implementation Plan

- [x] 1. Write the tests
  - [x] 1.1 Add `kit/power/test/power.test.ts`
    - Tests for the manifest, the skills copies, the server config, the overview and the folder contents. They fail until task 2
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 2.1, 2.2, 2.3, 3.1, 3.2, 3.3, 3.4, 3.5, 4.1, 4.2, 5.1_

- [x] 2. Build the Power
  - [x] 2.1 Write `kit/power/plugin.json`, `kit/power/mcp.json` and `kit/power/dev.kiro/INSTRUCTIONS.md`
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 3.1, 3.2, 4.1_
  - [x] 2.2 Copy `.kiro/skills/compose-receipt/` and `.kiro/skills/start-third-app/` into `kit/power/skills/`
    - _Requirements: 2.1, 2.2, 2.3_

- [x] 3. Checkpoint - Ensure all tests pass
  - Run `pnpm test`. Remove `kit/power/src/.gitkeep` only if `src/` is no longer needed by `tsconfig.json`

- [x] 4. Write the stage record
  - [x] 4.1 Add `records/2026-12-02-power.md`: what a Power is per the docs, what this one bundles, how Tony installs it, what was not proved, test counts
    - _Requirement: 5.2_

- [x] 5. Final checkpoint - Ensure all tests pass
  - Run `pnpm test`, check `git status --short`, push `feature/power`

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["2.1", "2.2"] },
    { "id": 2, "tasks": ["3"] },
    { "id": 3, "tasks": ["4.1"] },
    { "id": 4, "tasks": ["5"] }
  ]
}
```
