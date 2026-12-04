# Implementation Plan: One length choice from three

Tests come before the code they test. Run `pnpm test` at every checkpoint. Commit by explicit path.

## Tasks

- [x] 1. Take the before pictures (requirements 1.6).
- [x] 2. Update the unit and browser checks that pin the keys, and add `length-choice.browser.test.ts` (requirements 1.1 to 3.3).
- [x] 3. Change `dock.ts`, `shelves.ts`, `text.ts` and `style.css`.
- [x] 4. Checkpoint: run `pnpm test` from the repo root.
- [x] 5. Take the after pictures into `records/images/morning-1f/`, write the record section, recount spec folders.

## Task dependency graph

```json
{
  "waves": [
    { "id": "1", "dependsOn": [] },
    { "id": "2", "dependsOn": ["1"] },
    { "id": "3", "dependsOn": ["2"] },
    { "id": "4", "dependsOn": ["3"] },
    { "id": "5", "dependsOn": ["4"] }
  ]
}
```
