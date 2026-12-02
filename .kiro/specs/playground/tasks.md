# Implementation Plan

- [ ] 1. Core check and examples
  - [ ] 1.1 Write tests first: `site/test/playground-core.unit.test.ts` (Properties 1, 2, 3, 4) and `site/test/playground-text.unit.test.ts` (Property 8)
    - _Requirements: 2.1, 3.1 to 3.6, 4.1, 4.3, 4.4, 5.1_
  - [ ] 1.2 Add `site/src/playground-core.ts`, `site/src/playground-examples.ts`, `site/src/playground-text.ts`
    - _Requirements: 3.1 to 3.7, 4.1, 4.3, 4.4_

- [ ] 2. The page
  - [ ] 2.1 Write tests first: `site/test/playground.browser.test.ts` (Properties 5, 7) and the build, link and artifact tests in `site/test/playground-build.test.ts` (Property 6)
    - _Requirements: 1.1 to 1.5, 2.2, 2.3, 3.5, 3.7_
  - [ ] 2.2 Add `site/playground/index.html`, `site/src/playground.ts`, the styles, the second input and fill in `site/vite.config.ts`, and the footer link in `site/index.html`
    - _Requirements: 1.1 to 1.5, 2.1 to 2.4, 3.8, 4.2_

- [ ] 3. Checkpoint: run `pnpm test`, `pnpm --filter ./site exec vite build`, and `pnpm prove` in `tools/prove/`

- [ ] 4. Write the record `records/2026-12-02-playground.md`
  - _Requirement: none. The roadmap asks for a short record at the end of every stage_

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["1.2"] },
    { "id": 2, "tasks": ["2.1"] },
    { "id": 3, "tasks": ["2.2"] },
    { "id": 4, "tasks": ["3"] },
    { "id": 5, "tasks": ["4"] }
  ]
}
```
