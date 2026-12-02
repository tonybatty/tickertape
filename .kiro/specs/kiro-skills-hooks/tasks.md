# Implementation Plan: Kiro skills and hooks

## Overview

Files are in `.kiro/skills/`, `.kiro/hooks/`, `kit/core/scripts/render-document.ts` and `kit/core/test/kiro/`. The only existing files changed are the root `package.json` (one script) and nothing in `kit/core/src/`.

Tests come before the code they test. Every test task is required. Run `pnpm test` from the repo root at each checkpoint. Tests use vitest and fast-check, with at least 100 runs per random property and a `// Feature: kiro-skills-hooks, Property N: ...` tag on each.

## Tasks

- [ ] 1. The preview script
  - [ ] 1.1 Write the tests
    - File: `kit/core/test/kiro/preview.test.ts`: **Property 5** (the cases of the design) and **Property 6**. Needs the Worked_Example, so write it first (task 2.2 makes it; this task's test reads `.kiro/skills/compose-receipt/references/example-receipt.json`)
    - _Requirements: 3.1, 3.2, 3.3, 3.4_
  - [ ] 1.2 Write the script
    - Create `kit/core/scripts/render-document.ts` and add `receipt:preview` to the root `package.json`
    - _Requirements: 3.1, 3.2, 3.3, 3.4_

- [ ] 2. The compose-receipt skill
  - [ ] 2.1 Write the tests
    - File: `kit/core/test/kiro/skills.test.ts`: **Properties 1, 2, 3, 4 and 7**. Shared helpers in `kit/core/test/kiro/helpers.ts` (frontmatter parser, backtick token reader, repo root)
    - _Requirements: 1.1 to 1.4, 2.1 to 2.6, 4.1 to 4.6_
  - [ ] 2.2 Write the Worked_Example
    - Create `.kiro/skills/compose-receipt/references/example-receipt.json`
    - _Requirements: 2.5_
  - [ ] 2.3 Write the skill
    - Create `.kiro/skills/compose-receipt/SKILL.md`
    - _Requirements: 1.1 to 1.4, 2.1 to 2.6_

- [ ] 3. The start-third-app skill
  - Create `.kiro/skills/start-third-app/SKILL.md`. Its tests are in task 2.1
  - _Requirements: 1.1 to 1.4, 4.1 to 4.6_

- [ ] 4. The hooks
  - [ ] 4.1 Write the tests
    - File: `kit/core/test/kiro/hooks.test.ts`: **Properties 8, 9, 10 and 11**
    - _Requirements: 5.1 to 5.5_
  - [ ] 4.2 Write the Hook_Script and the Hook_Files
    - Create `.kiro/hooks/test-kit-package.mjs`, `.kiro/hooks/test-kit-on-save.json` and `.kiro/hooks/review-finished-spec.json`. Leave `.kiro/hooks/test-after-task.json` as it is
    - _Requirements: 5.1 to 5.5_

- [ ] 5. Checkpoint
  - Run `pnpm test`. Every test passes. Run `pnpm receipt:preview .kiro/skills/compose-receipt/references/example-receipt.json` and open both pictures

- [ ] 6. The record
  - Write `records/2026-12-02-kiro-skills-hooks.md`: result, the exact test command and counts, what was built, the Kiro doc pages used, what was not proved (the hooks have not run in a live Kiro session), and any saved rule or imported skill used
  - _Requirements: 6.2_

## Notes

- Never weaken, skip or remove a test. Never edit `kit/core/src/` to make a skill example pass. If a task cannot be done as written, stop and say why
- The `mcp-server` and the Power are not in this spec

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["2.1", "4.1"] },
    { "id": 1, "tasks": ["2.2", "4.2"] },
    { "id": 2, "tasks": ["1.1", "2.3", "3"] },
    { "id": 3, "tasks": ["1.2"] },
    { "id": 4, "tasks": ["5"] },
    { "id": 5, "tasks": ["6"] }
  ]
}
```
