# Design: Property 18 fails now and then

## Cause

Two checks in the test are not true for every input the generators can draw.

- Rounding. `buildPaper` hands the kit `lengthBudgetMm: budgetCm * 10` and the kit compares exact millimetres. `lengthCm` is rounded to one decimal. A paper of 290.125 mm has `lengthCm` 29 and does not fit a 29 cm budget.
- Substring. The generator makes On this day texts as short as `Er.`. `squash` removes spaces and lower-cases, so `er.` is found inside `december.`.

## Change

Only `apps/brief/test/receipt/budget-build.property.test.ts` changes.

- The guard becomes `unreduced.ok && unreduced.page.totalLengthMm <= budgetCm * 10`.
- A helper `count(haystack, needle)` counts non-overlapping appearances. The removed text check builds the same input with `news.data.onThisDay = null` and a budget of 10000 cm, and requires `count(text, needle) <= count(base, needle)`.
- `budget-build.regression.test.ts` holds the two counterexamples as fixed inputs, so the cause shows without luck. It asserts the measured numbers (290.125 mm, `lengthCm` 29) and that the new checks hold for them.

## Correctness properties

**Property 1: The fit guard uses the builder's measure.** For every input, if the unreduced paper is at most `budgetCm * 10` mm, nothing is left out for length. _Checks expected behaviour 1._

**Property 2: Removed text does not come back.** For every input where On this day was left out, its text appears in the paper no more often than in the paper built without On this day. _Checks expected behaviour 2._

## Choices

- Counting against a baseline, not requiring a longer On this day text in the generator. The generator stays as it is, so the input space is not narrowed.
- The 60 s timeout is left in place. It is not the cause and removing it is outside this fix.
