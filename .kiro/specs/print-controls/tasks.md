# Implementation Plan: Print controls and the first screen

Tests come before the code. Run `pnpm test` at every checkpoint. Part 1 is requirements 1, part 3 is requirements 2 and 3, part 5 is requirements 4.

## Tasks

- [x] 1. Write the tests for requirements 1.1 to 1.6: keys do not print, Connect does not print, Print story prints once (Requirements 1.1 to 1.6).
- [x] 2. Rewrite the tests that pin that pressing a key prints (Requirements 1.2).
- [x] 3. Build the keys, the Print story button and connect-only (Requirements 1.1 to 1.6).
- [x] 4. Checkpoint: run `pnpm test`.
- [x] 5. Write the layout checks for requirements 2, 3 and 4 (Requirements 2.1 to 4.2).
- [x] 6. Build the status row and the layout changes (Requirements 2.1 to 3.6).
- [x] 7. Move Print paper under the printer and fit the first screen (Requirements 4.1, 4.2).
- [x] 8. Checkpoint: run `pnpm test`.
- [x] 9. Append the group to `records/2026-12-03-round-7.md`.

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
    },
    {
      "id": "6",
      "dependsOn": [
        "5"
      ]
    },
    {
      "id": "7",
      "dependsOn": [
        "6"
      ]
    },
    {
      "id": "8",
      "dependsOn": [
        "7"
      ]
    },
    {
      "id": "9",
      "dependsOn": [
        "8"
      ]
    }
  ]
}
```
