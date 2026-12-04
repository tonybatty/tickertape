# Implementation Plan: Printer settings in plain view

Tests come before the code. Run `pnpm test` at every checkpoint.

## Tasks

- [x] 1. Write `kit/web/test/known-printers.unit.test.ts` and the connect tests with a fake `navigator.usb` (Requirements 1.2, 3.2 to 4.4).
- [x] 2. Build `known-printers.ts`, `connectOnly`, the row and the text (Requirements 1.1 to 4.4).
- [x] 3. Show the row on the Story dispenser, the Morning Paper and the site, and drop the disclosure (Requirements 1.1, 2.1).
- [x] 4. Checkpoint: run `pnpm test`.
- [x] 5. Write the browser checks: Connect visible before any print on each page, the recognised flow, the ask flow (Requirements 1.1, 3.3, 4.1).
- [x] 6. Append the group to `records/2026-12-03-round-7.md`.
- [x] 7. Morning fix 1e, tests first: `kit/web/test/settings.property.test.ts` (shared key, migration order, shared key wins), `kit/web/test/controls.unit.test.ts` (a second page sees a change at its next print), and the cross-page browser check on the assembled release pages (Requirements 5.1 to 5.4).
- [x] 8. Morning fix 1e: one key in `kit/web/src/settings.ts`, `usePrinting` re-reads it, the site passes `browserStorage()`, the README's dev section says dev origins do not share (Requirements 5.1 to 5.4).
- [x] 9. Checkpoint: run `pnpm test`. Append `## 1e. One printer setting for all pages` to `records/2026-12-04-morning-1c.md`.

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
