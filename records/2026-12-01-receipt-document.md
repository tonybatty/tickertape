# Run record: receipt-document

Date: 2026-12-01
Branch: `feature/receipt-document`, merged into `master` (`b418988`)
Spec: `.kiro/specs/receipt-document/`

This record was written afterwards from the commit history and notes from the run. Tony adds what happened on the first night.

## Result

All 24 tasks in `tasks.md` are ticked and committed. `pnpm test` passed at the end with 35 test files and 457 tests. Requirements and design were not edited.

## What was built

In `kit/core/src/`: Limits, the Part definition model and registry, a Zod schema builder with version identifiers, the validator with suggestions and structural limits, the ten standard Parts (textLine, blankLine, bar, image, group, listItem, list, table, cut, qrCode), the builder, the expander, the JSON Schema generator and the public entry point.

## Property tests

Property tests are in `kit/core/test/properties/`. The design has 15 numbered properties. They include serialization round trip, validation is idempotent, the validator never throws, every error has a resolvable path, valid documents contain no null, and mutating a valid document to break one rule always fails.

## Issues

1. **Taskrunner plan ran in an empty directory.** The first plan (`plan_1796086883743587000`) found its workspace empty. All tasks were blocked and nothing was invented. The repo is `/Users/tony/dev/apps/tickertape`. The plan folders under `taskrunner_main/` are not the repo.
2. **Reviewers looked in the wrong place.** In the second plan, reviewers kept reporting blockers because they inspected the empty plan folder, not the repo. Work that was truly missing, such as the task 3 schema builder, was added where needed.
3. **Property tests were renamed.** Commit `d2012a3` renamed the property tests after their design properties.
4. **The layout spec needed updating.** After this build, the receipt-layout spec was brought in line with the parts as built (`2bd436f`), with six fixes.

## Not done

Nothing in the task list. Nothing was pushed in the first run. The branch was pushed later.
