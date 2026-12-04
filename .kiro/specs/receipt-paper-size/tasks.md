# Implementation Plan: The on-screen paper at real proportions

Tests come before the code. Run `pnpm test` at every checkpoint.

## Tasks

- [x] 1. Write the property tests for `paperCssWidth` and the browser check for the sizes (Requirements 1 to 6).
- [x] 2. Build `paperCssWidth` and the sizes in `ScreenPrinter` and `press.css` (Requirements 1 to 6).
- [x] 3. Make `records/images/round7/eh/paper-scale-compare.png` (Requirement 7).
- [x] 4. Checkpoint: run `pnpm test`.
- [x] 5. Append the group to `records/2026-12-03-round-7.md`.

## Task dependency graph

```json
{
  "tasks": [
    {
      "id": "1",
      "dependsOn": []
    },
    {
      "id": "2",
      "dependsOn": [
        "1"
      ]
    },
    {
      "id": "3",
      "dependsOn": [
        "2"
      ]
    },
    {
      "id": "4",
      "dependsOn": [
        "3"
      ]
    },
    {
      "id": "5",
      "dependsOn": [
        "4"
      ]
    }
  ]
}
```
