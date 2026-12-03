# Implementation Plan: Property 18 fails now and then

Tests come before the code they test. Run `pnpm test` at every checkpoint. Commit by explicit path.

## Tasks

- [x] 1. Write `apps/brief/test/receipt/budget-build.regression.test.ts` with the two counterexamples. Expected behaviours 1 and 2.
- [x] 2. Run it against the old checks to show the cause (the old guard is true for 290.125 mm, the old substring check fails for `Er.`). Record the numbers.
- [x] 3. Change the two checks in `apps/brief/test/receipt/budget-build.property.test.ts`. Expected behaviours 1, 2 and 3.
- [x] 4. Replay the four failing seeds against the fixed property.
- [x] 5. Checkpoint: run `pnpm test` five times in a row. All five green. Expected behaviour 4.
- [x] 6. Write `records/2026-12-03-round-3-p18.md`.

## Task dependency graph

```json
{
  "tasks": [
    { "id": 1, "dependsOn": [] },
    { "id": 2, "dependsOn": [1] },
    { "id": 3, "dependsOn": [2] },
    { "id": 4, "dependsOn": [3] },
    { "id": 5, "dependsOn": [4] },
    { "id": 6, "dependsOn": [5] }
  ]
}
```
