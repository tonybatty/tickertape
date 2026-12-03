# Design: Check: keep the wide Story dispenser and the Morning Paper's fetch on open

## Cause

Not a defect. Confirmed in code and tests.

## Change

- Test only: `apps/stories/test/browser/layout.browser.test.ts`.

## Correctness properties

**Property 1: The laptop column stays wide.** At 1366 by 768 the `.machine` element is at least 640 px wide. _Checks expected behaviour 1._

## Choices

- The paper's fetch on open already has a test, so none was added.
