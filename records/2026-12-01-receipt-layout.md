# Run record: receipt-layout

Date: 2026-12-01
Branch: `feature/receipt-layout`, merged into `master` (`0b3d3d5` is the last merge)
Spec: `.kiro/specs/receipt-layout/`

This record was written afterwards from the commit history and notes from the run. Tony adds what happened on the first night.

## Result

All 13 tasks are ticked and committed. `pnpm test` passed with 623 tests after task 13, and 625 after the list-gap change. The design has 39 numbered properties.

## What was built

In `kit/core/src/layout/`: layout types, printer profile validation and measurement, text shaping, character resolution and truncation, layout for text, group, bar, cut, list (hanging indent, nested), table (column resolution), image and QR code, Page assembly and the `layout` entry point, length budget reduction, and the public exports. `kit/core/scripts/sample-receipt.ts` and `pnpm sample:layout` print a sample receipt.

## Tasks and commits

| Task | Commit |
| --- | --- |
| 1 Layout types and arbitraries | `6268378` |
| 2 Profile validation | `d88db18` |
| 3 Text, characters, truncation | `046672d` |
| 4 Checkpoint | `5fe8e5e` |
| 5 Dispatch, text, group, bar, cut | `beaa77e` |
| 6 Lists | `fc36097` |
| 7 Tables | `45f207d` |
| 8 Image and QR | `e6e9262` |
| 9 Page assembly and entry point | `b32cd3e` |
| 10 Checkpoint | `999b649` |
| 11 Length budget | `c908ae0` |
| 12 Exports | `ef3f843` |
| 13 Final checkpoint | `733cb92` |

## Issues

1. **Task 10 was ticked before task 9 was built.** The first unattended run ended at `999b649` with 581 tests. Tasks 9, 11, 12 and 13 were missing: `page.ts`, `layout.ts`, `budget.ts` and the exports. The run was marked incomplete. Tasks 9 to 13 were finished one by one afterwards.
2. **Budget reduction threw on some documents.** Task 11 was committed as `c908ae0` before the full test run passed. Documents with Variants made layout throw, because a Variant's children had the same Path as the full Part's children. Fix `e5a51de` added a `contentPath` helper in `budget.ts` and a regression test.
3. **Push rules were relaxed on purpose.** `c2a4f29` changed `.kiro/steering/unattended.md` so a build may push its feature branch, and may merge into master and push it once every task is ticked and tests pass.
4. **List marker gap.** `3a46080` added a one-cell gap between list markers and item text. The spec, code and tests were all updated, with two new tests (bullet and number gap, very narrow paper).
5. **Layout output seen later on the golden.** In the 58 mm sample receipt from raster encoding, the table headings "Qty" and "Price" touch. This is a layout matter and is not fixed.

## Not done

Nothing in the task list.
